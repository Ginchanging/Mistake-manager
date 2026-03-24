#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use base64::{engine::general_purpose::STANDARD as BASE64, Engine};
use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{collections::HashMap, fs, path::PathBuf};
use tauri::Manager;
use uuid::Uuid;

#[derive(Clone)]
struct AppState {
    db_path: PathBuf,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Problem {
    id: String,
    subject: String,
    title: String,
    question_text: String,
    answer_text: String,
    analysis_text: String,
    notes: String,
    my_thoughts: String,
    error_summary: String,
    correct_summary: String,
    status: String,
    error_reason: String,
    tags: Vec<String>,
    image_paths: Vec<String>,
    ocr_raw_text: String,
    ai_explanation: String,
    created_at: String,
    updated_at: String,
    reviewed_at: Option<String>,
    review_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ProblemDraft {
    subject: String,
    title: String,
    question_text: String,
    answer_text: String,
    analysis_text: String,
    notes: String,
    my_thoughts: String,
    error_summary: String,
    correct_summary: String,
    status: String,
    error_reason: String,
    tags: Vec<String>,
    image_paths: Vec<String>,
    ocr_raw_text: String,
    ai_explanation: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ProblemFilter {
    keyword: Option<String>,
    subjects: Option<Vec<String>>,
    status: Option<Vec<String>>,
    tags: Option<Vec<String>>,
    with_images: Option<bool>,
    with_ai_explanation: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ChatSession {
    id: String,
    problem_id: String,
    created_at: String,
    updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ChatMessage {
    id: String,
    session_id: String,
    role: String,
    content: String,
    created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ProblemChatPayload {
    session: ChatSession,
    messages: Vec<ChatMessage>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ProviderConfig {
    provider: String,
    enabled: bool,
    base_url: String,
    model: String,
    app_id: Option<String>,
    timeout_ms: i64,
    max_retries: i64,
    api_key_alias: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct AppSettings {
    theme: String,
    current_model_provider: String,
    provider_configs: HashMap<String, ProviderConfig>,
    subject_options: Vec<String>,
    status_options: Vec<String>,
    review_reminder_days: i64,
    enable_dev_mock_fallback: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct DashboardData {
    total_problems: i64,
    today_due_count: i64,
    recent_problems: Vec<Problem>,
    by_subject: Vec<SubjectCount>,
    by_status: Vec<StatusCount>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct SubjectCount {
    subject: String,
    count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StatusCount {
    status: String,
    count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ReasonCount {
    reason: String,
    count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct TrendItem {
    date: String,
    count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StatisticsData {
    total_problems: i64,
    by_subject: Vec<SubjectCount>,
    by_status: Vec<StatusCount>,
    by_error_reason: Vec<ReasonCount>,
    trend7d: Vec<TrendItem>,
    trend30d: Vec<TrendItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ImportExportPayload {
    version: String,
    exported_at: String,
    problems: Vec<Problem>,
    chats: Vec<ProblemChatPayload>,
    settings: Option<AppSettings>,
}

fn now() -> String {
    Utc::now().to_rfc3339()
}

fn default_settings() -> AppSettings {
    AppSettings {
        theme: "system".to_string(),
        current_model_provider: "openai".to_string(),
        provider_configs: HashMap::new(),
        subject_options: vec![
            "数学".to_string(),
            "物理".to_string(),
            "化学".to_string(),
            "生物".to_string(),
            "语文".to_string(),
            "英语".to_string(),
            "政治".to_string(),
            "历史".to_string(),
            "地理".to_string(),
            "自定义科目".to_string(),
        ],
        status_options: vec!["已弄懂".to_string(), "不懂".to_string(), "没看".to_string(), "待复习".to_string()],
        review_reminder_days: 2,
        enable_dev_mock_fallback: true,
    }
}

fn open_conn(state: &AppState) -> Result<Connection, String> {
    let conn = Connection::open(&state.db_path).map_err(|e| e.to_string())?;
    conn.execute_batch(
        r#"
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS problems (
  id TEXT PRIMARY KEY, subject TEXT, title TEXT, question_text TEXT, answer_text TEXT, analysis_text TEXT, notes TEXT,
  my_thoughts TEXT, error_summary TEXT, correct_summary TEXT, status TEXT, error_reason TEXT, tags_json TEXT, image_paths_json TEXT,
  ocr_raw_text TEXT, ai_explanation TEXT, created_at TEXT, updated_at TEXT, reviewed_at TEXT, review_count INTEGER
);
CREATE TABLE IF NOT EXISTS problem_images (id INTEGER PRIMARY KEY AUTOINCREMENT, problem_id TEXT, path TEXT);
CREATE TABLE IF NOT EXISTS tags (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS problem_tags (problem_id TEXT, tag_id INTEGER, PRIMARY KEY(problem_id, tag_id));
CREATE TABLE IF NOT EXISTS chat_sessions (id TEXT PRIMARY KEY, problem_id TEXT UNIQUE, created_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS chat_messages (id TEXT PRIMARY KEY, session_id TEXT, role TEXT, content TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS review_logs (id TEXT PRIMARY KEY, problem_id TEXT, reviewed_at TEXT, status TEXT);
CREATE TABLE IF NOT EXISTS app_settings (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL);
"#,
    )
    .map_err(|e| e.to_string())?;
    Ok(conn)
}

fn to_json<T: Serialize>(value: &T) -> String {
    serde_json::to_string(value).unwrap_or_else(|_| "[]".to_string())
}

fn from_json_vec(value: String) -> Vec<String> {
    serde_json::from_str::<Vec<String>>(&value).unwrap_or_default()
}

fn row_to_problem(row: &rusqlite::Row<'_>) -> rusqlite::Result<Problem> {
    Ok(Problem {
        id: row.get(0)?,
        subject: row.get(1)?,
        title: row.get(2)?,
        question_text: row.get(3)?,
        answer_text: row.get(4)?,
        analysis_text: row.get(5)?,
        notes: row.get(6)?,
        my_thoughts: row.get(7)?,
        error_summary: row.get(8)?,
        correct_summary: row.get(9)?,
        status: row.get(10)?,
        error_reason: row.get(11)?,
        tags: from_json_vec(row.get(12)?),
        image_paths: from_json_vec(row.get(13)?),
        ocr_raw_text: row.get(14)?,
        ai_explanation: row.get(15)?,
        created_at: row.get(16)?,
        updated_at: row.get(17)?,
        reviewed_at: row.get(18)?,
        review_count: row.get(19)?,
    })
}

fn fetch_all_problems(conn: &Connection) -> Result<Vec<Problem>, String> {
    let mut stmt = conn.prepare("SELECT * FROM problems").map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], row_to_problem).map_err(|e| e.to_string())?;
    let mut list = Vec::new();
    for row in rows {
        list.push(row.map_err(|e| e.to_string())?);
    }
    list.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
    Ok(list)
}

#[tauri::command]
fn initialize_database(state: tauri::State<AppState>) -> Result<(), String> {
    if let Some(parent) = state.db_path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let conn = open_conn(&state)?;
    let count: i64 = conn.query_row("SELECT COUNT(*) FROM problems", [], |r| r.get(0)).map_err(|e| e.to_string())?;
    if count == 0 {
        let sample = ProblemDraft {
            subject: "数学".to_string(),
            title: "二次函数最值".to_string(),
            question_text: "已知 $f(x)=x^2-4x+1$，求最小值。".to_string(),
            answer_text: "最小值 -3".to_string(),
            analysis_text: "配方法".to_string(),
            notes: "".to_string(),
            my_thoughts: "".to_string(),
            error_summary: "概念不清".to_string(),
            correct_summary: "".to_string(),
            status: "待复习".to_string(),
            error_reason: "概念不清".to_string(),
            tags: vec!["二次函数".to_string()],
            image_paths: vec![],
            ocr_raw_text: "".to_string(),
            ai_explanation: Some("关注顶点式".to_string()),
        };
        let ts = now();
        conn.execute(
            "INSERT INTO problems VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,NULL,0)",
            params![
                format!("problem_{}", Uuid::new_v4()),
                sample.subject,
                sample.title,
                sample.question_text,
                sample.answer_text,
                sample.analysis_text,
                sample.notes,
                sample.my_thoughts,
                sample.error_summary,
                sample.correct_summary,
                sample.status,
                sample.error_reason,
                to_json(&sample.tags),
                to_json(&sample.image_paths),
                sample.ocr_raw_text,
                sample.ai_explanation.unwrap_or_default(),
                ts,
                ts,
            ],
        )
        .map_err(|e| e.to_string())?;
    }
    let settings_count: i64 = conn.query_row("SELECT COUNT(*) FROM app_settings", [], |r| r.get(0)).map_err(|e| e.to_string())?;
    if settings_count == 0 {
        conn.execute(
            "INSERT OR REPLACE INTO app_settings (id,payload) VALUES (1,?1)",
            [to_json(&default_settings())],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn list_problems(state: tauri::State<AppState>, filter: Option<ProblemFilter>) -> Result<Vec<Problem>, String> {
    let conn = open_conn(&state)?;
    let mut list = fetch_all_problems(&conn)?;
    if let Some(f) = filter {
        let key = f.keyword.unwrap_or_default().to_lowercase();
        list.retain(|p| {
            (key.is_empty()
                || p.title.to_lowercase().contains(&key)
                || p.question_text.to_lowercase().contains(&key)
                || p.tags.iter().any(|t| t.to_lowercase().contains(&key)))
                && f.subjects.as_ref().map(|v| v.is_empty() || v.contains(&p.subject)).unwrap_or(true)
                && f.status.as_ref().map(|v| v.is_empty() || v.contains(&p.status)).unwrap_or(true)
                && f.tags.as_ref().map(|v| v.is_empty() || v.iter().all(|t| p.tags.contains(t))).unwrap_or(true)
                && (!f.with_images.unwrap_or(false) || !p.image_paths.is_empty())
                && (!f.with_ai_explanation.unwrap_or(false) || !p.ai_explanation.trim().is_empty())
        });
    }
    Ok(list)
}

#[tauri::command]
fn get_problem(state: tauri::State<AppState>, id: String) -> Result<Option<Problem>, String> {
    let conn = open_conn(&state)?;
    conn.query_row("SELECT * FROM problems WHERE id = ?1", [id], row_to_problem)
        .optional()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn create_problem(state: tauri::State<AppState>, draft: ProblemDraft) -> Result<Problem, String> {
    let conn = open_conn(&state)?;
    let id = format!("problem_{}", Uuid::new_v4());
    let ts = now();
    conn.execute(
        "INSERT INTO problems VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,NULL,0)",
        params![
            id, draft.subject, draft.title, draft.question_text, draft.answer_text, draft.analysis_text, draft.notes,
            draft.my_thoughts, draft.error_summary, draft.correct_summary, draft.status, draft.error_reason,
            to_json(&draft.tags), to_json(&draft.image_paths), draft.ocr_raw_text, draft.ai_explanation.unwrap_or_default(), ts, ts
        ],
    ).map_err(|e| e.to_string())?;
    get_problem(state, id)?.ok_or_else(|| "create failed".to_string())
}

#[tauri::command]
fn update_problem(state: tauri::State<AppState>, id: String, draft: ProblemDraft) -> Result<Problem, String> {
    let conn = open_conn(&state)?;
    conn.execute(
        "UPDATE problems SET subject=?2,title=?3,question_text=?4,answer_text=?5,analysis_text=?6,notes=?7,my_thoughts=?8,error_summary=?9,correct_summary=?10,status=?11,error_reason=?12,tags_json=?13,image_paths_json=?14,ocr_raw_text=?15,ai_explanation=?16,updated_at=?17 WHERE id=?1",
        params![id, draft.subject, draft.title, draft.question_text, draft.answer_text, draft.analysis_text, draft.notes, draft.my_thoughts, draft.error_summary, draft.correct_summary, draft.status, draft.error_reason, to_json(&draft.tags), to_json(&draft.image_paths), draft.ocr_raw_text, draft.ai_explanation.unwrap_or_default(), now()],
    ).map_err(|e| e.to_string())?;
    get_problem(state, id)?.ok_or_else(|| "update failed".to_string())
}

#[tauri::command] fn delete_problem(state: tauri::State<AppState>, id: String) -> Result<(), String> { open_conn(&state)?.execute("DELETE FROM problems WHERE id=?1",[id]).map_err(|e| e.to_string())?; Ok(()) }
#[tauri::command] fn batch_delete_problems(state: tauri::State<AppState>, ids: Vec<String>) -> Result<(), String> { let conn=open_conn(&state)?; for id in ids { conn.execute("DELETE FROM problems WHERE id=?1",[id]).map_err(|e| e.to_string())?; } Ok(()) }
#[tauri::command] fn batch_update_problem_status(state: tauri::State<AppState>, ids: Vec<String>, status: String) -> Result<(), String> { let conn=open_conn(&state)?; for id in ids { conn.execute("UPDATE problems SET status=?2, updated_at=?3 WHERE id=?1",params![id,status,now()]).map_err(|e| e.to_string())?; } Ok(()) }
#[tauri::command] fn increment_review(state: tauri::State<AppState>, problem_id: String, next_status: Option<String>) -> Result<Option<Problem>, String> { open_conn(&state)?.execute("UPDATE problems SET review_count=review_count+1, reviewed_at=?2, updated_at=?2, status=COALESCE(?3,status) WHERE id=?1",params![problem_id,now(),next_status]).map_err(|e| e.to_string())?; get_problem(state,problem_id) }
#[tauri::command] fn list_all_tags(state: tauri::State<AppState>) -> Result<Vec<String>, String> { let problems=list_problems(state,None)?; let mut tags=Vec::new(); for p in problems { for t in p.tags { if !tags.contains(&t){ tags.push(t);} } } tags.sort(); Ok(tags) }

#[tauri::command]
fn get_dashboard_data(state: tauri::State<AppState>) -> Result<DashboardData, String> {
    let conn = open_conn(&state)?;
    let list = fetch_all_problems(&conn)?;
    let mut by_subject = HashMap::new();
    let mut by_status = HashMap::new();
    for p in &list {
        *by_subject.entry(p.subject.clone()).or_insert(0) += 1;
        *by_status.entry(p.status.clone()).or_insert(0) += 1;
    }
    Ok(DashboardData {
        total_problems: list.len() as i64,
        today_due_count: list.iter().filter(|p| p.status != "已弄懂").count() as i64,
        recent_problems: list.iter().take(5).cloned().collect(),
        by_subject: by_subject.into_iter().map(|(subject,count)| SubjectCount{subject,count}).collect(),
        by_status: by_status.into_iter().map(|(status,count)| StatusCount{status,count}).collect(),
    })
}

fn trend(list: &[Problem], days: i64) -> Vec<TrendItem> {
    let mut counter: HashMap<String, i64> = HashMap::new();
    for i in 0..days {
        let day = (Utc::now().date_naive() - chrono::Duration::days(i)).format("%Y-%m-%d").to_string();
        counter.insert(day, 0);
    }
    for p in list {
        if let Some(day) = p.created_at.split('T').next() {
            if let Some(item) = counter.get_mut(day) {
                *item += 1;
            }
        }
    }
    let mut result: Vec<_> = counter.into_iter().map(|(date, count)| TrendItem { date, count }).collect();
    result.sort_by(|a, b| a.date.cmp(&b.date));
    result
}

#[tauri::command]
fn get_statistics(state: tauri::State<AppState>, _days: Option<i64>) -> Result<StatisticsData, String> {
    let conn = open_conn(&state)?;
    let list = fetch_all_problems(&conn)?;
    let mut by_subject = HashMap::new(); let mut by_status = HashMap::new(); let mut by_reason = HashMap::new();
    for p in &list { *by_subject.entry(p.subject.clone()).or_insert(0)+=1; *by_status.entry(p.status.clone()).or_insert(0)+=1; if !p.error_reason.is_empty(){ *by_reason.entry(p.error_reason.clone()).or_insert(0)+=1; } }
    Ok(StatisticsData{
        total_problems:list.len() as i64,
        by_subject:by_subject.into_iter().map(|(subject,count)| SubjectCount{subject,count}).collect(),
        by_status:by_status.into_iter().map(|(status,count)| StatusCount{status,count}).collect(),
        by_error_reason:by_reason.into_iter().map(|(reason,count)| ReasonCount{reason,count}).collect(),
        trend7d:trend(&list,7), trend30d:trend(&list,30),
    })
}

#[tauri::command]
fn get_problem_chat(state: tauri::State<AppState>, problem_id: String) -> Result<Option<ProblemChatPayload>, String> {
    let conn = open_conn(&state)?;
    let session: Option<ChatSession> = conn.query_row("SELECT id, problem_id, created_at, updated_at FROM chat_sessions WHERE problem_id=?1",[problem_id],|r| Ok(ChatSession{id:r.get(0)?,problem_id:r.get(1)?,created_at:r.get(2)?,updated_at:r.get(3)?})).optional().map_err(|e| e.to_string())?;
    let Some(session)=session else { return Ok(None); };
    let mut stmt=conn.prepare("SELECT id,session_id,role,content,created_at FROM chat_messages WHERE session_id=?1 ORDER BY created_at ASC").map_err(|e| e.to_string())?;
    let rows=stmt.query_map([session.id.clone()],|r| Ok(ChatMessage{id:r.get(0)?,session_id:r.get(1)?,role:r.get(2)?,content:r.get(3)?,created_at:r.get(4)?})).map_err(|e| e.to_string())?;
    let mut messages=Vec::new(); for row in rows { messages.push(row.map_err(|e| e.to_string())?); }
    Ok(Some(ProblemChatPayload{session,messages}))
}

#[tauri::command]
fn append_chat_message(state: tauri::State<AppState>, problem_id: String, role: String, content: String) -> Result<ProblemChatPayload, String> {
    let conn=open_conn(&state)?; let ts=now();
    let session_id: String = conn.query_row("SELECT id FROM chat_sessions WHERE problem_id=?1",[problem_id.clone()],|r| r.get(0)).optional().map_err(|e| e.to_string())?.unwrap_or_else(|| format!("chat_{}",Uuid::new_v4()));
    conn.execute("INSERT OR REPLACE INTO chat_sessions (id,problem_id,created_at,updated_at) VALUES (?1,?2,COALESCE((SELECT created_at FROM chat_sessions WHERE problem_id=?2),?3),?3)",params![session_id,problem_id,ts]).map_err(|e| e.to_string())?;
    conn.execute("INSERT INTO chat_messages (id,session_id,role,content,created_at) VALUES (?1,?2,?3,?4,?5)",params![format!("msg_{}",Uuid::new_v4()),session_id,role,content,now()]).map_err(|e| e.to_string())?;
    get_problem_chat(state,problem_id)?.ok_or_else(|| "chat missing".to_string())
}

#[tauri::command]
fn get_settings(state: tauri::State<AppState>) -> Result<AppSettings, String> {
    let conn = open_conn(&state)?;
    let payload: Option<String> = conn.query_row("SELECT payload FROM app_settings WHERE id=1",[],|r| r.get(0)).optional().map_err(|e| e.to_string())?;
    if let Some(json)=payload { serde_json::from_str(&json).map_err(|e| e.to_string()) } else { Err("settings not found".to_string()) }
}

#[tauri::command]
fn save_settings(state: tauri::State<AppState>, settings: AppSettings) -> Result<AppSettings, String> {
    let conn=open_conn(&state)?; conn.execute("INSERT OR REPLACE INTO app_settings (id,payload) VALUES (1,?1)",[to_json(&settings)]).map_err(|e| e.to_string())?; Ok(settings)
}

#[tauri::command]
fn export_json_data(state: tauri::State<AppState>) -> Result<ImportExportPayload, String> {
    let conn = open_conn(&state)?;
    let problems = fetch_all_problems(&conn)?;
    let mut chats = Vec::new();

    let mut sessions_stmt = conn
        .prepare("SELECT id, problem_id, created_at, updated_at FROM chat_sessions")
        .map_err(|e| e.to_string())?;
    let sessions = sessions_stmt
        .query_map([], |r| {
            Ok(ChatSession {
                id: r.get(0)?,
                problem_id: r.get(1)?,
                created_at: r.get(2)?,
                updated_at: r.get(3)?,
            })
        })
        .map_err(|e| e.to_string())?;

    for session in sessions {
        let session = session.map_err(|e| e.to_string())?;
        let mut msg_stmt = conn
            .prepare("SELECT id, session_id, role, content, created_at FROM chat_messages WHERE session_id=?1 ORDER BY created_at ASC")
            .map_err(|e| e.to_string())?;
        let msg_rows = msg_stmt
            .query_map([session.id.clone()], |r| {
                Ok(ChatMessage {
                    id: r.get(0)?,
                    session_id: r.get(1)?,
                    role: r.get(2)?,
                    content: r.get(3)?,
                    created_at: r.get(4)?,
                })
            })
            .map_err(|e| e.to_string())?;
        let mut messages = Vec::new();
        for msg in msg_rows {
            messages.push(msg.map_err(|e| e.to_string())?);
        }
        chats.push(ProblemChatPayload { session, messages });
    }

    Ok(ImportExportPayload {
        version: "1.0.0".to_string(),
        exported_at: now(),
        problems,
        chats,
        settings: get_settings(state).ok(),
    })
}

#[tauri::command]
fn import_json_data(state: tauri::State<AppState>, payload: ImportExportPayload) -> Result<(), String> {
    let conn=open_conn(&state)?;
    conn.execute("DELETE FROM chat_messages",[]).map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM chat_sessions",[]).map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM problems",[]).map_err(|e| e.to_string())?;
    for p in payload.problems {
        conn.execute("INSERT INTO problems VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20)",params![p.id,p.subject,p.title,p.question_text,p.answer_text,p.analysis_text,p.notes,p.my_thoughts,p.error_summary,p.correct_summary,p.status,p.error_reason,to_json(&p.tags),to_json(&p.image_paths),p.ocr_raw_text,p.ai_explanation,p.created_at,p.updated_at,p.reviewed_at,p.review_count]).map_err(|e| e.to_string())?;
    }
    for c in payload.chats {
        conn.execute("INSERT INTO chat_sessions VALUES (?1,?2,?3,?4)",params![c.session.id,c.session.problem_id,c.session.created_at,c.session.updated_at]).map_err(|e| e.to_string())?;
        for m in c.messages { conn.execute("INSERT INTO chat_messages VALUES (?1,?2,?3,?4,?5)",params![m.id,m.session_id,m.role,m.content,m.created_at]).map_err(|e| e.to_string())?; }
    }
    if let Some(settings)=payload.settings { save_settings(state,settings)?; }
    Ok(())
}

#[tauri::command] fn backup_database(state: tauri::State<AppState>, path: String) -> Result<(), String> { fs::copy(&state.db_path,PathBuf::from(path)).map_err(|e| e.to_string())?; Ok(()) }
#[tauri::command] fn restore_database(state: tauri::State<AppState>, path: String) -> Result<(), String> { fs::copy(PathBuf::from(path),&state.db_path).map_err(|e| e.to_string())?; Ok(()) }

#[tauri::command]
fn read_file_as_base64(path: String) -> Result<String, String> {
    let bytes = fs::read(&path).map_err(|e| e.to_string())?;
    let mime = if path.ends_with(".jpg") || path.ends_with(".jpeg") { "image/jpeg" } else { "image/png" };
    Ok(format!("data:{};base64,{}", mime, BASE64.encode(bytes)))
}

fn resolve_db_path(app: &tauri::App) -> Result<PathBuf, String> {
    let app_data = app.path().app_data_dir().map_err(|e| e.to_string())?.ok_or_else(|| "app data dir not found".to_string())?;
    Ok(app_data.join("mistake-manager.sqlite"))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_stronghold::Builder::new(|password| {
            let mut hasher = Sha256::new();
            hasher.update(password.as_ref());
            hasher.finalize().to_vec()
        }).build())
        .setup(|app| { app.manage(AppState { db_path: resolve_db_path(app)? }); Ok(()) })
        .invoke_handler(tauri::generate_handler![
            initialize_database,
            list_problems,
            get_problem,
            create_problem,
            update_problem,
            delete_problem,
            batch_delete_problems,
            batch_update_problem_status,
            increment_review,
            list_all_tags,
            get_dashboard_data,
            get_statistics,
            get_problem_chat,
            append_chat_message,
            get_settings,
            save_settings,
            export_json_data,
            import_json_data,
            backup_database,
            restore_database,
            read_file_as_base64
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri app");
}
