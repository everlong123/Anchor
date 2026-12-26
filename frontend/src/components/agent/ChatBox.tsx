import { FormEvent, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ArrowUpRight, BookOpen, ChartNoAxesCombined, ChevronDown,
  ChevronRight, Loader2, MessageSquare, PanelLeftClose, PanelLeftOpen, Plus, Search,
  ShieldCheck, Trash2, X } from "lucide-react";
import { deleteChatSession, fetchChatHistory, fetchChatSessions, sendChat } from "@/api/agent";
import { ChatMessage } from "@/components/agent/ChatMessage";
import { Markdown } from "@/components/agent/Markdown";
import { AnswerFeedback } from "@/components/agent/AnswerFeedback";
import { BrandMark } from "@/components/common/BrandMark";
import { errorMessage } from "@/api/client";
import { ChatTurn, Feedback, StoredTurn } from "@/types/agent";
import { useMarket } from "@/hooks/useMarket";
import { useI18n, t } from "@/lib/i18n";
import { evidenceSymbols, historyGroup, storedTurnPair } from "@/lib/agentPresentation";
import { cn } from "@/lib/utils";

type VisibleTurn = ChatTurn & { failed?: boolean };

export function ChatBox() {
  const { symbol } = useMarket();
  const { locale } = useI18n();
  const vi = locale === "vi";
  const queryClient = useQueryClient();
  const [sessionId, setSessionId] = useState(() => localStorage.getItem("agentSession") || crypto.randomUUID());
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<VisibleTurn[]>([]);
  const [pendingSession, setPendingSession] = useState<string | null>(null);
  const [evidence, setEvidence] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState("");
  const [awayFromBottom, setAwayFromBottom] = useState(false);
  const activeSession = useRef(sessionId);
  activeSession.current = sessionId;
  const seededSession = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const historyToggle = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const pendingRequest = useRef<string | null>(null);
  const pendingQuestion = useRef("");
  const busy = pendingSession === sessionId;

  const sessionsQuery = useQuery({ queryKey: ["agent-sessions"], queryFn: fetchChatSessions,
    staleTime: 15_000, retry: 1 });
  const historyQuery = useQuery({ queryKey: ["agent-history", sessionId],
    queryFn: () => fetchChatHistory(sessionId), retry: 1 });
  const historyBlocked = historyQuery.isError && !turns.length
    && sessionsQuery.data?.some(session => session.session_id === sessionId);

  useEffect(() => { localStorage.setItem("agentSession", sessionId); }, [sessionId]);
  useEffect(() => {
    if (seededSession.current === sessionId || !historyQuery.data) return;
    seededSession.current = sessionId;
    const stored = historyQuery.data.flatMap(storedTurnPair);
    setTurns(pendingRequest.current === sessionId
      ? [...stored, { role: "user", content: pendingQuestion.current }]
      : stored);
  }, [historyQuery.data, sessionId]);
  useEffect(() => {
    const area = inputRef.current;
    if (!area) return;
    area.style.height = "auto";
    area.style.height = `${Math.min(area.scrollHeight, 176)}px`;
  }, [input]);
  useEffect(() => {
    if (!awayFromBottom) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "instant" });
  }, [turns, busy, evidence, awayFromBottom]);
  useEffect(() => {
    if (!historyOpen || !window.matchMedia("(max-width: 767px)").matches) return;
    const sidebar = sidebarRef.current;
    const controls = () => Array.from(sidebar?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input, [tabindex="0"]') ?? []);
    controls()[0]?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setHistoryOpen(false);
        historyToggle.current?.focus();
      }
      if (event.key === "Tab") {
        const items = controls();
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [historyOpen]);

  const updateFeedback = (vote: Feedback) => {
    const queryKey = ["agent-history", sessionId];
    void queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData<StoredTurn[]>(queryKey, rows =>
      rows?.map(row => row.id === vote.id ? { ...row, ...vote } : row));
    void queryClient.invalidateQueries({ queryKey });
    if (activeSession.current === sessionId) {
      setTurns(prev => prev.map(turn => turn.id === vote.id ? { ...turn, ...vote } : turn));
    }
  };

  const submit = async (message: string) => {
    if (!message.trim() || pendingRequest.current || historyQuery.isPending || historyBlocked) return;
    pendingRequest.current = sessionId;
    pendingQuestion.current = message.trim();
    seededSession.current = sessionId;
    setAwayFromBottom(false);
    setTurns(prev => [...prev, { role: "user", content: message.trim() }]);
    setInput("");
    setEvidence("");
    setPendingSession(sessionId);
    try {
      const result = await sendChat(sessionId, message.trim(), symbol, text => {
        if (activeSession.current === sessionId) setEvidence(text);
      });
      void queryClient.invalidateQueries({ queryKey: ["agent-history", sessionId] });
      void queryClient.invalidateQueries({ queryKey: ["agent-sessions"] });
      if (activeSession.current !== sessionId) return;
      setTurns(prev => [...prev, { role: "assistant", id: result.message_id ?? undefined,
        content: result.assistant_message, tools: result.tools, suggested_questions: result.suggested_questions,
        tool_count: result.tool_count, answer_source: result.answer_source,
        planner: result.planner, timings: result.timings }]);
    } catch (error) {
      if (activeSession.current !== sessionId) return;
      setTurns(prev => [...prev, { role: "assistant", failed: true,
        content: error instanceof Error ? error.message : errorMessage(error, t("agent.failed", locale)) }]);
    } finally {
      pendingRequest.current = null;
      setEvidence("");
      setPendingSession(null);
    }
  };

  const onSubmit = (event: FormEvent) => { event.preventDefault(); void submit(input); };
  const openSession = (id: string) => {
    if (id === activeSession.current) { setHistoryOpen(false); return; }
    activeSession.current = id;
    seededSession.current = null;
    setSessionId(id);
    setTurns([]);
    setInput("");
    setEvidence("");
    setNotice("");
    setAwayFromBottom(false);
    setHistoryOpen(false);
    setDeleteId(null);
  };
  const newChat = () => openSession(crypto.randomUUID());
  const removeSession = async (id: string) => {
    setDeleting(true);
    setNotice("");
    try {
      await deleteChatSession(id);
      if (id === activeSession.current) newChat();
      await queryClient.invalidateQueries({ queryKey: ["agent-sessions"] });
      queryClient.removeQueries({ queryKey: ["agent-history", id], exact: true });
      setDeleteId(null);
    } catch (error) { setNotice(errorMessage(error, t("agent.failed", locale))); }
    finally { setDeleting(false); }
  };
  const pickPrompt = (prompt: string) => { setInput(prompt); inputRef.current?.focus(); };
  const sessions = (sessionsQuery.data ?? []).filter(session =>
    (session.title || "").toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const groups = [
    { key: "today", label: vi ? "Hôm nay" : "Today" },
    { key: "week", label: vi ? "7 ngày qua" : "Previous 7 days" },
    { key: "older", label: vi ? "Trước đó" : "Earlier" },
  ];
  const lastAnswer = [...turns].reverse().find(turn => turn.role === "assistant" && !turn.failed);
  const relatedSymbols = evidenceSymbols(lastAnswer?.tools);
  const prompts = [
    { icon: ChartNoAxesCombined, label: vi ? "Xem giá và khối lượng" : "See price and volume",
      text: vi ? `Giá và khối lượng ${symbol} phiên gần nhất có gì đáng chú ý?` : `What stands out in the latest price and volume for ${symbol}?` },
    { icon: Search, label: vi ? "Đọc tín hiệu kỹ thuật" : "Read technical signals",
      text: vi ? `Phân tích các chỉ báo kỹ thuật của ${symbol}.` : `Analyze the technical indicators for ${symbol}.` },
    { icon: ChartNoAxesCombined, label: vi ? "So sánh mô hình dự báo" : "Compare forecast models",
      text: vi ? `So sánh các mô hình dự báo cho ${symbol}.` : `Compare forecast models for ${symbol}.` },
    { icon: BookOpen, label: vi ? "Hiểu một chỉ số" : "Understand an indicator",
      text: vi ? "RSI và MACD cho biết điều gì? Đọc chúng cùng nhau như thế nào?" : "What do RSI and MACD tell us, and how do we read them together?" },
  ];

  return (
    <section className={cn("agent-workspace", historyOpen && "agent-history-open")} aria-label={vi ? "Trợ lý AI Anchor" : "Anchor AI assistant"}>
      <button className="agent-history-backdrop" tabIndex={-1} aria-label={vi ? "Đóng lịch sử" : "Close history"} onClick={() => setHistoryOpen(false)} />
      <aside ref={sidebarRef} id="agent-history" className="agent-sidebar" aria-label={vi ? "Lịch sử hội thoại" : "Conversation history"}>
        <div className="agent-sidebar-top">
          <span className="agent-sidebar-title"><MessageSquare size={17} />{vi ? "Hội thoại" : "Conversations"}</span>
          <button className="agent-icon-button agent-mobile-close" onClick={() => { setHistoryOpen(false); historyToggle.current?.focus(); }} aria-label={vi ? "Đóng lịch sử" : "Close history"}><X size={18} /></button>
        </div>
        <button className="agent-new-chat" onClick={newChat}><Plus size={17} />{t("agent.new_chat", locale)}</button>
        <label className="agent-history-search"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder={vi ? "Tìm hội thoại" : "Search conversations"} aria-label={vi ? "Tìm hội thoại" : "Search conversations"} />{search && <button onClick={() => setSearch("")} aria-label={vi ? "Xóa tìm kiếm" : "Clear search"}><X size={14} /></button>}</label>
        <div className="agent-history-list">
          {sessionsQuery.isPending ? <p className="agent-sidebar-status" role="status"><Loader2 size={14} className="animate-spin" />{t("agent.history_loading", locale)}</p>
            : sessionsQuery.isError ? <div className="agent-sidebar-status"><p>{vi ? "Chưa tải được lịch sử. Hội thoại của bạn chưa bị xóa." : "History could not load. Your conversations have not been deleted."}</p><button className="agent-text-button" onClick={() => void sessionsQuery.refetch()}>{vi ? "Thử lại" : "Try again"}</button></div>
            : !sessions.length ? <p className="agent-sidebar-status">{search ? (vi ? "Không tìm thấy hội thoại." : "No conversations found.") : (vi ? "Hội thoại của bạn sẽ xuất hiện tại đây." : "Your conversations will appear here.")}</p>
            : groups.map(group => {
              const rows = sessions.filter(session => historyGroup(session.last_active) === group.key);
              return rows.length ? <div key={group.key} className="agent-history-group"><h2>{group.label}</h2><ul>{rows.map(session => <li key={session.session_id} className={cn("agent-history-row", session.session_id === sessionId && "is-active")}>
                <div className="agent-history-entry"><button className="agent-session-button" aria-current={session.session_id === sessionId ? "true" : undefined} onClick={() => openSession(session.session_id)} title={session.title}><span>{session.title || t("agent.untitled", locale)}</span></button><button className="agent-delete-button" aria-label={`${t("agent.delete_chat", locale)}: ${session.title}`} title={t("agent.delete_chat", locale)} onClick={() => setDeleteId(deleteId === session.session_id ? null : session.session_id)}><Trash2 size={14} /></button></div>
                {deleteId === session.session_id && <div className="agent-delete-confirm"><p>{vi ? "Xóa vĩnh viễn hội thoại này?" : "Permanently delete this conversation?"}</p><div><button disabled={deleting} onClick={() => setDeleteId(null)}>{vi ? "Hủy" : "Cancel"}</button><button className="text-negative" disabled={deleting} onClick={() => void removeSession(session.session_id)}>{deleting ? (vi ? "Đang xóa…" : "Deleting…") : (vi ? "Xóa" : "Delete")}</button></div></div>}
              </li>)}</ul></div> : null;
            })}
          {notice && <p className="agent-sidebar-status text-negative" role="alert">{notice}</p>}
        </div>
        <div className="agent-sidebar-foot"><ShieldCheck size={16} /><span>{vi ? "Phân tích có cơ sở.\nQuyết định ở bạn." : "Evidence-led analysis.\nThe decision is yours."}</span></div>
      </aside>

      <div className="agent-main">
        <header className="agent-header">
          <div className="agent-header-identity"><button ref={historyToggle} className="agent-icon-button agent-history-toggle" aria-controls="agent-history" aria-expanded={historyOpen} aria-label={vi ? "Mở lịch sử hội thoại" : "Open conversation history"} onClick={() => setHistoryOpen(value => !value)}>{historyOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}</button><BrandMark className="h-7 w-7 text-primary" /><div><h1>Anchor <span>AI</span></h1><p>{vi ? "Trợ lý phân tích chứng khoán" : "Your financial research assistant"}</p></div></div>
          <div className="agent-header-actions"><span className="agent-related-symbol" title={vi ? "Mã hợp lệ trong bằng chứng của câu trả lời gần nhất" : "Valid symbols in the latest answer’s evidence"}>{vi ? "Mã trong kết quả" : "Result symbols"}{relatedSymbols.length ? ` · ${relatedSymbols.join(", ")}` : " · —"}</span><button className="agent-icon-button agent-mobile-new" onClick={newChat} aria-label={t("agent.new_chat", locale)}><Plus size={19} /></button></div>
        </header>

        <div ref={scrollRef} className="agent-scroll" onScroll={event => {
          const node = event.currentTarget;
          setAwayFromBottom(node.scrollHeight - node.scrollTop - node.clientHeight > 100);
        }}>
          {historyQuery.isPending && !turns.length ? <div className="agent-transcript-status" role="status"><Loader2 className="animate-spin" size={18} />{vi ? "Đang mở hội thoại…" : "Opening conversation…"}</div>
            : historyBlocked ? <div className="agent-transcript-status" role="alert"><p>{vi ? "Chưa thể mở hội thoại. Lịch sử vẫn được giữ lại." : "This conversation could not load. Your history is still saved."}</p><button className="agent-text-button" onClick={() => void historyQuery.refetch()}>{vi ? "Tải lại hội thoại" : "Reload conversation"}</button></div>
            : !turns.length ? <div className="agent-empty"><div className="agent-empty-mark"><BrandMark className="h-12 w-12" strokeWidth={1.6} /></div><h2>{vi ? "Bạn muốn phân tích cổ phiếu nào?" : "Which stock would you like to analyze?"}</h2><p className="agent-empty-description">{vi ? "Ghi mã trong câu hỏi để xác định cổ phiếu cần tra. Gợi ý chỉ điền vào ô soạn; bạn vẫn bấm gửi khi đã sẵn sàng." : "Include a ticker to identify the stock. Suggestions fill the composer; send only when you are ready."}</p><div className="agent-empty-context"><span className="agent-context-dot" />{vi ? "Mã đang xem" : "Selected symbol"} · <strong>{symbol}</strong></div><div className="agent-prompt-list">{prompts.map(({ icon: Icon, label, text }) => <button key={label} onClick={() => pickPrompt(text)}><Icon size={19} strokeWidth={1.6} /><span><strong>{label}</strong><span>{text}</span></span><ArrowUpRight size={16} /></button>)}</div><p className="agent-empty-note"><ShieldCheck size={14} />{vi ? "Nguồn, mốc dữ liệu và giới hạn sẽ đi cùng câu trả lời khi có truy xuất." : "Sources, data dates and limits accompany answers when retrieved."}</p></div>
            : <div className="agent-transcript" role="log" aria-label={vi ? "Nội dung hội thoại" : "Conversation"} aria-busy={busy}>
              {turns.map((turn, index) => <article key={turn.id ? `saved-${turn.id}` : `local-${index}`} className={cn("agent-turn", turn.role === "user" && "agent-user-turn")}>
                <ChatMessage turn={turn} failed={turn.failed} messageKey={`turn-${turn.id ?? index}`} />
                {turn.role === "assistant" && !turn.failed && <div className="agent-answer-footer">{turn.id != null && <AnswerFeedback id={turn.id} feedback={turn.feedback ?? null} feedback_reason={turn.feedback_reason ?? null} onSaved={updateFeedback} />}{index === turns.length - 1 && !pendingSession && <button className="agent-correct-button" onClick={() => pickPrompt(vi ? "Ý tôi là " : "What I meant was ")}>{vi ? "Làm rõ câu hỏi" : "Clarify question"}</button>}</div>}
                {turn.failed && <button className="agent-retry-button" disabled={!!pendingSession} onClick={() => {
                  const question = turns.slice(0, index).reverse().find(item => item.role === "user");
                  if (question) pickPrompt(question.content);
                }}>{vi ? "Chỉnh sửa và gửi lại" : "Edit and retry"}</button>}
                {turn.role === "assistant" && index === turns.length - 1 && !pendingSession && !!turn.suggested_questions?.length && <div className="agent-follow-ups"><p>{vi ? "Khám phá thêm" : "Explore further"}</p>{turn.suggested_questions.map(item => <button key={item} onClick={() => pickPrompt(item)}><span>{item}</span><ChevronRight size={15} /></button>)}</div>}
              </article>)}
              {busy && <div className="agent-working">
                {evidence && <div className="agent-working-evidence"><Markdown source={evidence} /></div>}
                <div className="agent-working-status" role="status"><Loader2 size={15} className="animate-spin" />{evidence ? (vi ? "Đã nhận dữ liệu · Đang tổng hợp" : "Data received · Composing the answer") : (vi ? "Đang xử lý câu hỏi" : "Processing the question")}</div>
              </div>}
            </div>}
        </div>

        <div className="agent-composer-area">
          {awayFromBottom && <button className="agent-scroll-bottom" onClick={() => { setAwayFromBottom(false); scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }); }} aria-label={vi ? "Đến tin nhắn mới nhất" : "Jump to latest message"}><ArrowDown size={17} /></button>}
          <form onSubmit={onSubmit} className="agent-composer"><textarea ref={inputRef} rows={1} aria-label={t("agent.placeholder", locale)} value={input} onChange={event => setInput(event.target.value)} placeholder={vi ? "Bạn muốn tìm hiểu điều gì?" : "What would you like to explore?"} onKeyDown={event => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && window.matchMedia("(min-width: 768px)").matches) { event.preventDefault(); void submit(input); }
          }} /><div className="agent-composer-toolbar"><details className="agent-context"><summary><span className="agent-context-dot" />{vi ? "Mã đang xem" : "Selected symbol"}<strong>{symbol}</strong><ChevronDown size={12} /></summary><p>{vi ? `Đây là mã đang xem: ${symbol}. Ghi mã trực tiếp trong câu hỏi để xác định cổ phiếu cần tra; Anchor không tự chèn mã này vào tin nhắn.` : `Selected symbol: ${symbol}. Include a ticker in your question to identify the stock; Anchor does not add it to your message.`}</p></details><span className="agent-enter-hint">{vi ? "Shift + Enter để xuống dòng" : "Shift + Enter for a new line"}</span><button type="submit" className="agent-send" disabled={!!pendingSession || historyQuery.isPending || historyBlocked || !input.trim()} aria-label={t("agent.send", locale)} title={t("agent.send", locale)}>{busy ? <Loader2 size={18} className="animate-spin" /> : <ArrowUp size={19} />}</button></div></form>
          {!!pendingSession && !busy && <p className="agent-composer-note" role="status">{vi ? "Anchor đang trả lời hội thoại trước. Bạn có thể soạn câu hỏi trong lúc chờ." : "Anchor is answering the previous conversation. You can draft your question while waiting."}</p>}
          <p className="agent-disclaimer">{vi ? "Anchor có thể mắc sai sót. Hãy kiểm tra nguồn và thời điểm dữ liệu. Không phải khuyến nghị đầu tư." : "Anchor can make mistakes. Check sources and data dates. This is not investment advice."}</p>
        </div>
      </div>
    </section>
  );
}
