"""
LangGraph AI Agent for HCP CRM
Tools:
1. log_interaction     - Capture & summarize HCP interaction via LLM
2. edit_interaction    - Modify existing logged interaction
3. get_hcp_history     - Retrieve past interactions for an HCP
4. suggest_followups   - AI-powered follow-up action suggestions
5. analyze_sentiment   - Analyze & classify HCP sentiment from notes
"""

import os
import json
from datetime import datetime
from typing import Optional
from dotenv import load_dotenv

from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage, ToolMessage
from langchain_core.tools import tool
from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode
from typing import TypedDict, Annotated

from sqlalchemy.orm import Session
import models

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
if not GROQ_API_KEY:
    print("  WARNING: GROQ_API_KEY not set in environment!")

MODEL_NAME = "llama-3.3-70b-versatile"   # gemma2-9b-it as fallback if needed

# ─── Global DB session holder (injected per request) ─────────────────────────
_db_session: Optional[Session] = None

def set_db_session(db: Session):
    global _db_session
    _db_session = db

def get_db_session() -> Session:
    global _db_session
    if _db_session is None:
        raise RuntimeError("DB session not set")
    return _db_session


# ─── Tool 1: Log Interaction ──────────────────────────────────────────────────
@tool
def log_interaction(
    hcp_name: str,
    interaction_type: str,
    raw_notes: str,
    attendees: str = "",
    materials_shared: str = "",
    samples_distributed: str = "",
) -> dict:
    """
    Logs a new HCP interaction. Uses LLM to summarize notes, extract entities,
    infer sentiment, and generate follow-up suggestions.
    
    Args:
        hcp_name: Full name of the HCP (doctor/specialist)
        interaction_type: Type - Meeting, Call, Email, Conference, Virtual
        raw_notes: Free-text notes about the interaction
        attendees: Comma-separated attendees
        materials_shared: Materials or brochures shared during interaction
        samples_distributed: Drug samples distributed
    
    Returns:
        dict with interaction_id and AI-generated summary
    """
    try:
        llm = ChatGroq(api_key=GROQ_API_KEY, model=MODEL_NAME, temperature=0.3)
        
        analysis_prompt = f"""You are a life sciences CRM assistant. Analyze this HCP interaction and extract structured data.

HCP: {hcp_name}
Type: {interaction_type}
Notes: {raw_notes}
Attendees: {attendees}
Materials: {materials_shared}
Samples: {samples_distributed}

Return ONLY a valid JSON object with these exact keys:
{{
  "summary": "2-3 sentence professional summary of the interaction",
  "topics_discussed": "key medical/scientific topics covered",
  "sentiment": "positive|neutral|negative",
  "outcomes": "concrete outcomes or agreements reached",
  "follow_up_actions": "immediate next steps",
  "suggested_followups": ["action 1", "action 2", "action 3"]
}}"""

        response = llm.invoke([HumanMessage(content=analysis_prompt)])
        
        # Parse JSON from response
        text = response.content.strip()
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        
        ai_data = json.loads(text)
        
        db = get_db_session()
        interaction = models.Interaction(
            hcp_name=hcp_name,
            interaction_type=interaction_type,
            interaction_date=datetime.utcnow(),
            attendees=attendees,
            topics_discussed=ai_data.get("topics_discussed", raw_notes[:500]),
            materials_shared=materials_shared,
            samples_distributed=samples_distributed,
            sentiment=ai_data.get("sentiment", "neutral"),
            outcomes=ai_data.get("outcomes", ""),
            follow_up_actions=ai_data.get("follow_up_actions", ""),
            ai_summary=ai_data.get("summary", ""),
            ai_suggested_followups=ai_data.get("suggested_followups", []),
            raw_chat_input=raw_notes,
        )
        db.add(interaction)
        db.commit()
        db.refresh(interaction)
        
        return {
            "success": True,
            "interaction_id": interaction.id,
            "summary": ai_data.get("summary", ""),
            "sentiment": ai_data.get("sentiment", "neutral"),
            "suggested_followups": ai_data.get("suggested_followups", []),
            "message": f"✅ Interaction with {hcp_name} logged successfully (ID: {interaction.id})"
        }
    except json.JSONDecodeError:
        # Fallback: save with raw notes if JSON parse fails
        try:
            db = get_db_session()
            interaction = models.Interaction(
                hcp_name=hcp_name,
                interaction_type=interaction_type,
                interaction_date=datetime.utcnow(),
                attendees=attendees,
                topics_discussed=raw_notes[:1000],
                materials_shared=materials_shared,
                samples_distributed=samples_distributed,
                sentiment="neutral",
                raw_chat_input=raw_notes,
                ai_summary="Auto-saved from chat input."
            )
            db.add(interaction)
            db.commit()
            db.refresh(interaction)
            return {
                "success": True,
                "interaction_id": interaction.id,
                "message": f"✅ Interaction logged (ID: {interaction.id}). AI analysis partial."
            }
        except Exception as e:
            return {"success": False, "error": str(e), "message": f"❌ Failed to save interaction: {str(e)}"}
    except Exception as e:
        return {"success": False, "error": str(e), "message": f"❌ Failed to log interaction: {str(e)}"}


# ─── Tool 2: Edit Interaction ─────────────────────────────────────────────────
@tool
def edit_interaction(
    interaction_id: int,
    field: str,
    new_value: str,
) -> dict:
    """
    Edits a specific field of an existing HCP interaction.

    Args:
        interaction_id: ID of the interaction to update
        field: Field name to update (e.g., sentiment, outcomes)
        new_value: New value to set

    Returns:
        Dictionary with update status and details
    """
    try:
        db = get_db_session()

        # ✅ FIX: handle string → int conversion
        if isinstance(interaction_id, str):
            if interaction_id.isdigit():
                interaction_id = int(interaction_id)
            else:
                return {
                    "success": False,
                    "message": f"❌ Invalid interaction_id: {interaction_id}"
                }

        interaction = db.query(models.Interaction).filter(
            models.Interaction.id == interaction_id
        ).first()
        
        if not interaction:
            return {"success": False, "message": f"❌ Interaction ID {interaction_id} not found."}
        
        allowed_fields = [
            "hcp_name", "interaction_type", "attendees", "topics_discussed",
            "materials_shared", "samples_distributed", "sentiment",
            "outcomes", "follow_up_actions", "ai_summary"
        ]
        
        if field not in allowed_fields:
            return {
                "success": False,
                "message": f"❌ Field '{field}' cannot be edited. Allowed: {', '.join(allowed_fields)}"
            }
        
        old_value = getattr(interaction, field, "")
        setattr(interaction, field, new_value)
        interaction.updated_at = datetime.utcnow()

        db.commit()
        db.refresh(interaction)
        
        return {
            "success": True,
            "interaction_id": interaction_id,
            "field_updated": field,
            "old_value": str(old_value),
            "new_value": new_value,
            "message": f"✅ Interaction {interaction_id}: '{field}' updated successfully."
        }

    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "message": f"❌ Edit failed: {str(e)}"
        }

# ─── Tool 3: Get HCP History ──────────────────────────────────────────────────
@tool
def get_hcp_history(hcp_name: str, limit: int = 5) -> dict:
    """
    Retrieves the interaction history for a specific HCP (Healthcare Professional).
    
    Args:
        hcp_name: Name of the HCP to look up (partial match supported)
        limit: Maximum number of interactions to return (default 5)
    
    Returns:
        dict with list of past interactions and summary statistics
    """
    try:
        db = get_db_session()
        interactions = (
            db.query(models.Interaction)
            .filter(models.Interaction.hcp_name.ilike(f"%{hcp_name}%"))
            .order_by(models.Interaction.created_at.desc())
            .limit(limit)
            .all()
        )
        
        if not interactions:
            return {
                "success": True,
                "count": 0,
                "message": f"No interaction history found for '{hcp_name}'.",
                "interactions": []
            }
        
        sentiment_counts = {"positive": 0, "neutral": 0, "negative": 0}
        result = []
        for i in interactions:
            sentiment_counts[i.sentiment or "neutral"] = sentiment_counts.get(i.sentiment or "neutral", 0) + 1
            result.append({
                "id": i.id,
                "date": i.interaction_date.isoformat() if i.interaction_date else "",
                "type": i.interaction_type,
                "topics": i.topics_discussed,
                "sentiment": i.sentiment,
                "summary": i.ai_summary,
                "outcomes": i.outcomes,
            })
        
        dominant_sentiment = max(sentiment_counts, key=sentiment_counts.get)
        
        return {
            "success": True,
            "hcp_name": hcp_name,
            "count": len(result),
            "dominant_sentiment": dominant_sentiment,
            "sentiment_breakdown": sentiment_counts,
            "interactions": result,
            "message": f"📋 Found {len(result)} interaction(s) for {hcp_name}. Dominant sentiment: {dominant_sentiment}."
        }
    except Exception as e:
        return {"success": False, "error": str(e), "message": f"❌ History lookup failed: {str(e)}"}


# ─── Tool 4: Suggest Follow-Ups ───────────────────────────────────────────────
@tool
def suggest_followups(
    hcp_name: str,
    context: str,
    product_focus: str = "general",
) -> dict:
    """
    Uses AI to suggest intelligent, personalized follow-up actions for an HCP
    based on interaction history and context.
    
    Args:
        hcp_name: Name of the HCP
        context: Recent interaction notes or context for generating suggestions
        product_focus: The pharmaceutical product or therapeutic area in focus
    
    Returns:
        dict with prioritized follow-up action list
    """
    try:
        db = get_db_session()
        # Get recent history
        past = (
            db.query(models.Interaction)
            .filter(models.Interaction.hcp_name.ilike(f"%{hcp_name}%"))
            .order_by(models.Interaction.created_at.desc())
            .limit(3)
            .all()
        )
        
        history_text = ""
        for p in past:
            history_text += f"- {p.interaction_date}: {p.interaction_type} | Topics: {p.topics_discussed} | Sentiment: {p.sentiment}\n"
        
        llm = ChatGroq(api_key=GROQ_API_KEY, model=MODEL_NAME, temperature=0.4)
        
        prompt = f"""You are an expert pharma field rep coach. Generate highly specific, actionable follow-up recommendations.

HCP: {hcp_name}
Product Focus: {product_focus}
Recent Context: {context}
Interaction History:
{history_text if history_text else "No previous history available."}

Return ONLY valid JSON:
{{
  "priority_actions": [
    {{"action": "specific action", "timeline": "within X days", "rationale": "why this matters"}},
    {{"action": "specific action", "timeline": "within X days", "rationale": "why this matters"}},
    {{"action": "specific action", "timeline": "within X days", "rationale": "why this matters"}}
  ],
  "engagement_score": 7,
  "relationship_stage": "developing|established|at-risk|champion",
  "recommended_resources": ["resource 1", "resource 2"]
}}"""
        
        response = llm.invoke([HumanMessage(content=prompt)])
        text = response.content.strip()
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        
        data = json.loads(text)
        actions = [a["action"] for a in data.get("priority_actions", [])]
        
        return {
            "success": True,
            "hcp_name": hcp_name,
            "priority_actions": data.get("priority_actions", []),
            "engagement_score": data.get("engagement_score", 5),
            "relationship_stage": data.get("relationship_stage", "developing"),
            "recommended_resources": data.get("recommended_resources", []),
            "message": f"💡 Generated {len(actions)} follow-up recommendations for {hcp_name}."
        }
    except Exception as e:
        return {"success": False, "error": str(e), "message": f"❌ Follow-up generation failed: {str(e)}"}


# ─── Tool 5: Analyze Sentiment ────────────────────────────────────────────────
@tool
def analyze_sentiment(
    interaction_id: int,
    notes: str = "",
) -> dict:
    """
    Uses the LLM to deeply analyze HCP sentiment from interaction notes,
    update the database, and provide rep coaching advice.
    
    Args:
        interaction_id: ID of the interaction to analyze (0 for ad-hoc analysis)
        notes: Free-text notes to analyze (used if interaction_id is 0)
    
    Returns:
        dict with sentiment classification, confidence score, and coaching tips
    """
    try:
        db = get_db_session()
        text_to_analyze = notes
        
        if interaction_id > 0:
            interaction = db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()
            if not interaction:
                return {"success": False, "message": f"❌ Interaction {interaction_id} not found."}
            text_to_analyze = f"{interaction.topics_discussed or ''} {interaction.outcomes or ''} {interaction.raw_chat_input or ''}"
        
        if not text_to_analyze.strip():
            return {"success": False, "message": "❌ No text available to analyze."}
        
        llm = ChatGroq(api_key=GROQ_API_KEY, model=MODEL_NAME, temperature=0.2)
        
        prompt = f"""You are a pharmaceutical sales expert analyzing HCP (Healthcare Professional) sentiment.

Text to analyze: "{text_to_analyze}"

Classify the HCP's sentiment and provide sales coaching. Return ONLY valid JSON:
{{
  "sentiment": "positive|neutral|negative",
  "confidence": 0.85,
  "sentiment_drivers": ["driver 1", "driver 2"],
  "objections_detected": ["objection 1"],
  "coaching_tips": ["tip 1", "tip 2"],
  "urgency_level": "high|medium|low",
  "brief_analysis": "2-sentence analysis of the HCP's stance"
}}"""
        
        response = llm.invoke([HumanMessage(content=prompt)])
        text = response.content.strip()
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        
        data = json.loads(text)
        
        # Update DB if interaction_id provided
        if interaction_id > 0:
            interaction = db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()
            if interaction:
                interaction.sentiment = data.get("sentiment", "neutral")
                interaction.updated_at = datetime.utcnow()
                db.commit()
        
        return {
            "success": True,
            "interaction_id": interaction_id,
            "sentiment": data.get("sentiment", "neutral"),
            "confidence": data.get("confidence", 0.5),
            "sentiment_drivers": data.get("sentiment_drivers", []),
            "objections_detected": data.get("objections_detected", []),
            "coaching_tips": data.get("coaching_tips", []),
            "urgency_level": data.get("urgency_level", "medium"),
            "brief_analysis": data.get("brief_analysis", ""),
            "message": f"🔍 Sentiment: {data.get('sentiment', 'neutral').upper()} (confidence: {int(data.get('confidence', 0.5)*100)}%)"
        }
    except Exception as e:
        return {"success": False, "error": str(e), "message": f"❌ Sentiment analysis failed: {str(e)}"}


# ─── LangGraph Agent State ────────────────────────────────────────────────────
class AgentState(TypedDict):
    messages: Annotated[list, add_messages]


TOOLS = [log_interaction, edit_interaction, get_hcp_history, suggest_followups, analyze_sentiment]

SYSTEM_PROMPT = """You are an AI-powered HCP (Healthcare Professional) CRM assistant for pharmaceutical field representatives.

You have access to these tools:
1. **log_interaction** - Log a new HCP meeting/call/interaction with AI summarization
2. **edit_interaction** - Modify an existing interaction record
3. **get_hcp_history** - Retrieve past interaction history for any HCP
4. **suggest_followups** - Generate AI-powered follow-up action recommendations
5. **analyze_sentiment** - Analyze HCP sentiment and provide sales coaching

Your role:
- Help field reps log interactions conversationally (natural language → structured data)
- Provide insights on HCP relationships and engagement trends
- Suggest smart follow-up actions based on context
- Be concise, professional, and action-oriented
- Always confirm what was logged/changed

When a user describes a meeting or interaction, USE the log_interaction tool immediately.
When asked for history, USE get_hcp_history.
When asked for follow-up suggestions, USE suggest_followups.
"""


def build_agent():
    """Build and return the LangGraph agent."""
    llm = ChatGroq(api_key=GROQ_API_KEY, model=MODEL_NAME, temperature=0.3)
    llm_with_tools = llm.bind_tools(TOOLS)
    
    def agent_node(state: AgentState):
        """Main agent reasoning node."""
        messages = state["messages"]
        # Add system prompt if not present
        if not any(isinstance(m, SystemMessage) for m in messages):
            messages = [SystemMessage(content=SYSTEM_PROMPT)] + messages
        response = llm_with_tools.invoke(messages)
        return {"messages": [response]}
    
    # Tool execution node
    tool_node = ToolNode(TOOLS)
    
    def should_continue(state: AgentState):
        """Determine if agent should continue or end."""
        last = state["messages"][-1]
        if hasattr(last, "tool_calls") and last.tool_calls:
            return "tools"
        return END
    
    # Build graph
    graph = StateGraph(AgentState)
    graph.add_node("agent", agent_node)
    graph.add_node("tools", tool_node)
    graph.set_entry_point("agent")
    graph.add_conditional_edges("agent", should_continue)
    graph.add_edge("tools", "agent")
    
    return graph.compile()


# ─── Run Agent (synchronous version) ──────────────────────────────────────────
def run_agent(message: str, session_id: str, db: Session) -> dict:
    """
    Run the agent synchronously and return the result.
    This is the main entry point called from FastAPI.
    """
    set_db_session(db)
    agent = build_agent()
    
    inputs = {"messages": [HumanMessage(content=message)]}
    
    try:
        result = agent.invoke(inputs)
        messages = result["messages"]
        
        final_message = ""
        tool_calls = []
        interaction_id = None
        
        for msg in messages:
            if isinstance(msg, AIMessage):
                if msg.content:
                    final_message = msg.content
            elif isinstance(msg, ToolMessage):
                try:
                    tool_result = json.loads(msg.content) if isinstance(msg.content, str) else msg.content
                    tool_calls.append({"tool": msg.name if hasattr(msg, 'name') else "tool", "result": tool_result})
                    if isinstance(tool_result, dict) and tool_result.get("interaction_id"):
                        interaction_id = tool_result["interaction_id"]
                except (json.JSONDecodeError, TypeError):
                    tool_calls.append({"tool": "tool", "result": {"message": str(msg.content)}})
        
        return {
            "response": final_message or "Task completed.",
            "tool_calls": tool_calls,
            "interaction_id": interaction_id
        }
    except Exception as e:
        print(f"Agent error: {str(e)}")
        import traceback
        traceback.print_exc()
        return {
            "response": f"Error: {str(e)}",
            "tool_calls": [],
            "interaction_id": None
        }