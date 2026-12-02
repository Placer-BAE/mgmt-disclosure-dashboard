import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import type { HoldingId, QuarterId } from '../types/holding';
import { answerLocally, buildGroundedContext } from '../utils/disclosureQa';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: string[];
  mode?: 'local' | 'ai';
  fallbackReason?: string;
}

interface DisclosureChatWidgetProps {
  selectedHolding: HoldingId;
  selectedQuarter: QuarterId;
}

const STARTER_QUESTIONS = [
  '우리금융 26년 1분기 CET1 왜 크게 증가했어?',
  '최신 분기 5대 지주 CIR 비교해줘',
  '5대 지주 보험사 K-ICS 순위 알려줘',
  'KB금융 26년 3분기 핵심 공시 요약해줘',
];

function renderFormattedText(text: string) {
  return text.split('\n').map((line, lineIdx) => {
    const tokens = line.split(/(\*\*[^*]+\*\*)/g);
    const isQuote = line.startsWith('> ');
    const content = tokens.map((tok, i) => {
      if (tok.startsWith('**') && tok.endsWith('**')) {
        return (
          <strong key={i} className="font-bold text-[#131722]">
            {tok.slice(2, -2)}
          </strong>
        );
      }
      return <span key={i}>{isQuote && i === 0 ? tok.slice(2) : tok}</span>;
    });

    if (line.trim() === '') return <div key={lineIdx} className="h-1.5" />;
    if (isQuote) {
      return (
        <div
          key={lineIdx}
          className="mt-1 border-l-2 border-[#2962FF] bg-[#F8F9FD] pl-2.5 py-1 text-[11px] text-[#434651]"
        >
          {content}
        </div>
      );
    }
    return (
      <p key={lineIdx} className="leading-relaxed">
        {content}
      </p>
    );
  });
}

export function DisclosureChatWidget({
  selectedHolding,
  selectedQuarter,
}: DisclosureChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: '5대 금융지주 공식 경영공시(2025.1Q~2026.3Q) 데이터를 기반으로 질문에 답변해 드립니다.\n아래 예시 질문을 누르거나 궁금한 지주·분기·지표를 입력해 보세요.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  const handleAsk = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: question,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    // 1. Always compute deterministic local quantitative answer first (0 hallucination)
    const localRes = answerLocally(question, selectedHolding, selectedQuarter);

    let fallbackReason: string | undefined;
    try {
      const context = buildGroundedContext(question, selectedHolding, selectedQuarter);
      const history = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-4)
        .map((m) => ({ role: m.role, text: m.text }));
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          history,
          context,
          localDraft: localRes.answer,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { mode?: string; answer?: string; reason?: string };
        if (data.mode === 'ai' && data.answer) {
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: 'assistant',
              text: data.answer!,
              sources: localRes.sources,
              mode: 'ai',
            },
          ]);
          setLoading(false);
          return;
        }
        fallbackReason = data.reason;
      } else {
        fallbackReason = `status_${res.status}`;
      }
    } catch {
      fallbackReason = 'network';
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: localRes.answer,
        sources: localRes.sources,
        mode: 'local',
        fallbackReason,
      },
    ]);
    setLoading(false);
  };

  return (
    <div className="print:hidden">
      {/* Floating Trigger Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#131722] hover:bg-[#2A2E39] text-white px-4 py-3 text-xs font-semibold shadow-lg transition-colors cursor-pointer"
          aria-label="공시 Q&A 열기"
        >
          <MessageSquare className="h-4 w-4" />
          <span>공시 Q&A</span>
        </button>
      )}

      {/* Chat Drawer Panel */}
      {open && (
        <div className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:right-5 sm:bottom-5 z-50 sm:w-[410px] h-[72vh] sm:h-[560px] flex flex-col rounded-xl border border-[#E0E3EB] bg-white shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#E0E3EB] bg-[#F8F9FD]">
            <div>
              <h3 className="text-sm font-bold text-[#131722]">경영공시 Q&A</h3>
              <p className="text-[11px] text-[#6A6D78]">
                공식 공시 수치·원문 기반 답변 ({selectedQuarter})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1.5 text-[#787B86] hover:text-[#131722] hover:bg-[#E0E3EB]/60 cursor-pointer"
              aria-label="닫기"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-3.5 py-2.5 space-y-1 ${
                    msg.role === 'user'
                      ? 'bg-[#131722] text-white'
                      : 'bg-[#F0F3FA]/80 text-[#2A2E39] border border-[#E0E3EB]/60'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="leading-relaxed">{msg.text}</p>
                  ) : (
                    renderFormattedText(msg.text)
                  )}

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="pt-2 mt-2 border-t border-[#E0E3EB] space-y-0.5">
                      <div className="text-[10px] font-semibold text-[#787B86]">공시 출처</div>
                      {msg.sources.slice(0, 3).map((s, idx) => (
                        <div key={idx} className="text-[10px] text-[#6A6D78] truncate">
                          • {s}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {msg.mode && (
                  <span className="mt-1 px-1 text-[10px] text-[#9598A1]">
                    {msg.mode === 'ai'
                      ? '공시 원문 심층 분석'
                      : `공시 정량 분석${msg.fallbackReason ? ` (${msg.fallbackReason})` : ''}`}
                  </span>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-start">
                <div className="rounded-xl bg-[#F0F3FA] px-3.5 py-2 text-xs text-[#6A6D78]">
                  공시 데이터를 확인하고 있습니다...
                </div>
              </div>
            )}

            {/* Starter chips on first view */}
            {messages.length === 1 && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleAsk(q)}
                    className="rounded-full border border-[#E0E3EB] bg-white hover:bg-[#F8F9FD] hover:border-[#131722] px-3 py-1.5 text-[11px] font-medium text-[#131722] text-left transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk(input);
            }}
            className="flex items-center gap-2 px-3 py-2.5 border-t border-[#E0E3EB] bg-white"
          >
            <input
              type="text"
              value={input}
              maxLength={250}
              onChange={(e) => setInput(e.target.value)}
              placeholder="예: 우리금융 26.1Q CET1 변동 원인"
              className="flex-1 rounded-full bg-[#F0F3FA] px-3.5 py-2 text-xs text-[#131722] placeholder:text-[#787B86] focus:outline-none focus:ring-1 focus:ring-[#131722]"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="inline-flex items-center justify-center rounded-full bg-[#131722] hover:bg-[#2A2E39] disabled:opacity-40 text-white p-2 transition-colors cursor-pointer"
              aria-label="질문 전송"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
