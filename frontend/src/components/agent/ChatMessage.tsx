import { AlertCircle, Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { ChatTurn } from "@/types/agent";
import { Markdown } from "@/components/agent/Markdown";
import { AnswerSources } from "@/components/agent/AnswerSources";
import { EvidenceChart } from "@/components/agent/EvidenceChart";
import { BrandMark } from "@/components/common/BrandMark";

export function ChatMessage({ turn, failed = false, messageKey }: { turn: ChatTurn; failed?: boolean; messageKey?: string }) {
  const vi = useI18n().locale === "vi";
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const resetTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(resetTimer.current), []);
  if (turn.role === "user") return <div className="agent-user-message">{turn.content}</div>;

  const copy = async () => {
    try { await navigator.clipboard.writeText(turn.content); setCopyState("copied"); }
    catch { setCopyState("failed"); }
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setCopyState("idle"), 2400);
  };

  return (
    <div className="agent-assistant-message">
      <div className="agent-answer-label"><BrandMark className="h-6 w-6 text-primary" /><span>Anchor</span></div>
      {failed ? <div className="agent-message-error" role="alert"><AlertCircle size={18} /><div><strong>{vi ? "Chưa nhận được câu trả lời" : "The answer could not be received"}</strong><p>{turn.content}</p></div></div>
        : <><Markdown source={turn.content} messageKey={messageKey} />
          <EvidenceChart tools={turn.tools ?? []} />
          {!!turn.tools?.length && <AnswerSources tools={turn.tools} messageKey={messageKey ?? "current"} />}
          <button className="agent-copy-button" onClick={() => void copy()} aria-label={vi ? "Sao chép câu trả lời" : "Copy answer"} title={vi ? "Sao chép câu trả lời" : "Copy answer"}>{copyState === "copied" ? <Check size={15} /> : <Copy size={15} />}<span role="status">{copyState === "copied" ? (vi ? "Đã sao chép" : "Copied") : copyState === "failed" ? (vi ? "Không thể sao chép" : "Could not copy") : (vi ? "Sao chép" : "Copy")}</span></button>
        </>}
    </div>
  );
}
