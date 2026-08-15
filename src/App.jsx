import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Brain,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileText,
  Flame,
  LayoutDashboard,
  MessageCircle,
  Network,
  Plus,
  Send,
  Sparkles,
  Target,
  Upload,
  X,
  Zap,
} from "lucide-react";

import "./App.css";

const initialNotices = [
  {
    id: 1,
    title: "Data Structures Examination",
    category: "exam",
    deadline: "2026-08-25",
    summary: "Data Structures examination will be conducted on August 25, 2026.",
    originalText:
      "The Computer Science Department has announced that the Data Structures examination will be conducted on August 25, 2026.",
  },
  {
    id: 2,
    title: "Applied Data Science & Generative AI Workshop",
    category: "event",
    deadline: "2026-08-20",
    summary:
      "Students must register for the 3-day Data Science and Generative AI workshop by August 20, 2026.",
    originalText:
      "Students interested in attending the workshop must complete registration on or before August 20, 2026. The workshop will be held from August 24 to August 26.",
  },
  {
    id: 3,
    title: "Summer Internship Applications",
    category: "internship",
    deadline: "2026-08-22",
    summary:
      "Students must submit their summer internship applications by August 22, 2026.",
    originalText:
      "The placement cell has announced that summer internship applications must be submitted by August 22, 2026.",
  },
];

const today = new Date("2026-08-15T12:00:00");

function daysLeft(dateString) {
  const date = new Date(`${dateString}T23:59:59`);
  return Math.ceil((date - today) / 86400000);
}

function getRisk(days, category) {
  let score = 100;

  if (days > 14) score -= 50;
  else if (days > 7) score -= 30;
  else if (days > 3) score -= 15;
  else if (days > 0) score -= 5;

  if (category === "internship") score += 8;
  if (category === "exam") score += 5;

  return Math.min(98, Math.max(18, score));
}

function riskInfo(score) {
  if (score >= 75)
    return {
      label: "HIGH RISK",
      className: "high",
      icon: "🔴",
    };

  if (score >= 50)
    return {
      label: "MEDIUM",
      className: "medium",
      icon: "🟡",
    };

  return {
    label: "LOW",
    className: "low",
    icon: "🟢",
  };
}

function categoryIcon(category) {
  if (category === "exam") return "📚";
  if (category === "internship") return "💼";
  if (category === "scholarship") return "🎓";
  return "📅";
}

function formatDate(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function App() {
  const [notices, setNotices] = useState(() => {
    try {
      const saved = localStorage.getItem("campuspulse_notices");
      return saved ? JSON.parse(saved) : initialNotices;
    } catch {
      return initialNotices;
    }
  });

  const [completed, setCompleted] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("campuspulse_completed")) || {};
    } catch {
      return {};
    }
  });

  const [activePage, setActivePage] = useState("dashboard");
  const [selectedTask, setSelectedTask] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [noticeText, setNoticeText] = useState("");
  const [uploading, setUploading] = useState(false);

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! I'm your CampusPulse AI Buddy. Ask me about deadlines, conflicts, workload, or what you should prioritize today.",
    },
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    localStorage.setItem("campuspulse_notices", JSON.stringify(notices));
  }, [notices]);

  useEffect(() => {
    localStorage.setItem("campuspulse_completed", JSON.stringify(completed));
  }, [completed]);

  const tasks = useMemo(() => {
    return notices
      .map((notice) => {
        const days = daysLeft(notice.deadline);
        const score = getRisk(days, notice.category);

        return {
          ...notice,
          days,
          score,
          risk: riskInfo(score),
          done: !!completed[notice.id],
        };
      })
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  }, [notices, completed]);

  const activeTasks = tasks.filter((t) => !t.done);
  const completedCount = tasks.filter((t) => t.done).length;
  const urgentCount = tasks.filter((t) => t.score >= 75 && !t.done).length;

  const conflicts = [
    {
      title: "Workshop & Academic Schedule",
      date: "24 Aug",
      description:
        "The AI workshop may overlap with regular academic/lab activities.",
    },
  ];

  const toggleComplete = (id) => {
    setCompleted((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  async function addNotice() {
    if (!noticeText.trim()) return;

    setUploading(true);

    try {
      const response = await fetch("https://campuspulse-7ee5.onrender.com/api/extract", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: noticeText,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Extraction failed");
      }

      const newNotice = {
        ...data,
        id: Date.now(),
        originalText: noticeText,
      };

      setNotices((prev) => [...prev, newNotice]);
      setNoticeText("");
      setShowAdd(false);
    } catch (error) {
      alert(`Could not analyze notice: ${error.message}`);
    } finally {
      setUploading(false);
    }
  }

  async function askAI(text = question) {
    if (!text.trim() || chatLoading) return;

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        text,
      },
    ]);

    setQuestion("");
    setChatLoading(true);

    try {
      const response = await fetch("https://campuspulse-7ee5.onrender.com/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: text,
          documents: notices,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "AI request failed");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.answer,
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `I couldn't connect to the AI assistant. ${error.message}`,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Brain size={23} />
          </div>
          <div>
            <strong>CampusPulse</strong>
            <span>Academic Intelligence</span>
          </div>
        </div>

        <div className="nav-section">
          <p>WORKSPACE</p>

          <button
            className={activePage === "dashboard" ? "nav active" : "nav"}
            onClick={() => setActivePage("dashboard")}
          >
            <LayoutDashboard size={18} />
            Dashboard
          </button>

          <button
            className={activePage === "tasks" ? "nav active" : "nav"}
            onClick={() => setActivePage("tasks")}
          >
            <CheckCircle2 size={18} />
            Tasks
            <span className="nav-count">{activeTasks.length}</span>
          </button>

          <button
            className={activePage === "ai" ? "nav active" : "nav"}
            onClick={() => setActivePage("ai")}
          >
            <MessageCircle size={18} />
            AI Buddy
          </button>

          <button
            className={activePage === "analytics" ? "nav active" : "nav"}
            onClick={() => setActivePage("analytics")}
          >
            <Target size={18} />
            Analytics
          </button>
        </div>

        <div className="sidebar-bottom">
          <div className="mini-profile">
            <div className="avatar">JD</div>
            <div>
              <strong>JD</strong>
              <span>Student</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace / </span>
            <strong>
              {activePage === "dashboard"
                ? "Dashboard"
                : activePage === "tasks"
                ? "Tasks"
                : activePage === "ai"
                ? "AI Buddy"
                : "Analytics"}
            </strong>
          </div>

          <div className="top-actions">
            <button className="icon-button">
              <Bell size={19} />
            </button>

            <button
              className="add-button"
              onClick={() => setShowAdd(true)}
            >
              <Plus size={18} />
              Add Notice
            </button>
          </div>
        </header>

        <div className="content">
          {activePage === "dashboard" && (
            <>
              <section className="hero">
                <div>
                  <div className="eyebrow">
                    <Sparkles size={14} />
                    PERSONAL ACADEMIC INTELLIGENCE
                  </div>

                  <h1>
                    Good morning, <span>JD.</span>
                  </h1>

                  <p>
                    Here's what needs your attention. CampusPulse is
                    continuously organizing your academic workload.
                  </p>
                </div>

                <div className="hero-orb">
                  <Brain size={58} />
                </div>
              </section>

              <section className="stats">
                <Stat
                  icon={<Target />}
                  title="Active Tasks"
                  value={activeTasks.length}
                  subtitle="Upcoming activities"
                />

                <Stat
                  icon={<Flame />}
                  title="High Risk"
                  value={urgentCount}
                  subtitle="Needs attention"
                  danger
                />

                <Stat
                  icon={<CheckCircle2 />}
                  title="Completed"
                  value={completedCount}
                  subtitle="Tasks finished"
                />

                <Stat
                  icon={<Network />}
                  title="Connections"
                  value={notices.length + 2}
                  subtitle="Academic relationships"
                />
              </section>

              <section className="grid-layout">
                <div className="panel">
                  <div className="panel-header">
                    <div>
                      <span className="section-label">PRIORITY QUEUE</span>
                      <h2>What needs attention?</h2>
                    </div>

                    <button
                      className="text-button"
                      onClick={() => setActivePage("tasks")}
                    >
                      View all <ArrowRight size={15} />
                    </button>
                  </div>

                  <div className="task-list">
                    {tasks.slice(0, 4).map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onClick={() => setSelectedTask(task)}
                        onComplete={() => toggleComplete(task.id)}
                      />
                    ))}
                  </div>
                </div>

                <div className="panel ai-preview">
                  <div className="ai-header">
                    <div className="ai-logo">
                      <Sparkles size={18} />
                    </div>
                    <div>
                      <span className="section-label">AI BUDDY</span>
                      <h2>Ask CampusPulse</h2>
                    </div>
                  </div>

                  <p className="ai-description">
                    Your academic updates, understood and connected.
                  </p>

                  <div className="quick-questions">
                    <button
                      onClick={() =>
                        askAI("What is my nearest deadline?")
                      }
                    >
                      What is my nearest deadline?
                    </button>

                    <button
                      onClick={() =>
                        askAI("What should I prioritize today?")
                      }
                    >
                      What should I prioritize today?
                    </button>

                    <button
                      onClick={() =>
                        askAI("What do I need to complete this week?")
                      }
                    >
                      What do I need to complete this week?
                    </button>
                  </div>

                  <button
                    className="open-ai"
                    onClick={() => setActivePage("ai")}
                  >
                    Open AI Buddy <ArrowRight size={16} />
                  </button>
                </div>
              </section>

              <section className="bottom-grid">
                <div className="panel">
                  <div className="panel-header">
                    <div>
                      <span className="section-label">WORKLOAD</span>
                      <h2>This week</h2>
                    </div>
                  </div>

                  <div className="workload">
                    {[
                      ["MON", 30],
                      ["TUE", 48],
                      ["WED", 72],
                      ["THU", 91],
                      ["FRI", 45],
                      ["SAT", 25],
                      ["SUN", 15],
                    ].map(([day, value]) => (
                      <div className="bar-column" key={day}>
                        <div className="bar-wrapper">
                          <div
                            className={`bar ${
                              value > 70
                                ? "bar-danger"
                                : value > 45
                                ? "bar-medium"
                                : ""
                            }`}
                            style={{ height: `${value}%` }}
                          />
                        </div>
                        <span>{day}</span>
                      </div>
                    ))}
                  </div>

                  <div className="workload-note">
                    <Zap size={15} />
                    <span>
                      <strong>Peak workload:</strong> Wednesday–Thursday
                    </span>
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <div>
                      <span className="section-label">ATTENTION</span>
                      <h2>Smart alerts</h2>
                    </div>
                  </div>

                  <div className="alert-list">
                    <div className="alert-item warning">
                      <AlertTriangle size={19} />
                      <div>
                        <strong>1 potential schedule conflict</strong>
                        <span>Workshop activities around Aug 24</span>
                      </div>
                    </div>

                    <div className="alert-item info">
                      <Clock3 size={19} />
                      <div>
                        <strong>Internship deadline approaching</strong>
                        <span>5 days remaining</span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}

          {activePage === "tasks" && (
            <section>
              <div className="page-title">
                <div>
                  <span className="section-label">TASK MANAGEMENT</span>
                  <h1>Academic Tasks</h1>
                  <p>
                    Prioritized using deadline proximity and academic
                    importance.
                  </p>
                </div>

                <button
                  className="add-button"
                  onClick={() => setShowAdd(true)}
                >
                  <Plus size={18} /> Add Notice
                </button>
              </div>

              <div className="task-grid">
                {tasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    large
                    onClick={() => setSelectedTask(task)}
                    onComplete={() => toggleComplete(task.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {activePage === "analytics" && (
            <section>
              <div className="page-title">
                <span className="section-label">INSIGHTS</span>
                <h1>Academic Analytics</h1>
                <p>
                  A quick view of your academic workload and risk profile.
                </p>
              </div>

              <div className="analytics-grid">
                <div className="analytics-card big">
                  <span>AVERAGE RISK</span>
                  <strong>
                    {Math.round(
                      tasks.reduce((a, b) => a + b.score, 0) /
                        Math.max(tasks.length, 1)
                    )}
                    /100
                  </strong>
                  <p>Overall academic deadline pressure</p>
                </div>

                <div className="analytics-card">
                  <span>UPCOMING</span>
                  <strong>{activeTasks.length}</strong>
                  <p>Active academic tasks</p>
                </div>

                <div className="analytics-card">
                  <span>HIGH RISK</span>
                  <strong>{urgentCount}</strong>
                  <p>Tasks requiring attention</p>
                </div>
              </div>

              <div className="panel analytics-panel">
                <span className="section-label">RISK DISTRIBUTION</span>
                <h2>Deadline intelligence</h2>

                {tasks.map((task) => (
                  <div className="risk-row" key={task.id}>
                    <div>
                      <strong>{task.title}</strong>
                      <span>{formatDate(task.deadline)}</span>
                    </div>

                    <div className="risk-track">
                      <div
                        className={`risk-fill ${task.risk.className}`}
                        style={{ width: `${task.score}%` }}
                      />
                    </div>

                    <strong>{task.score}</strong>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activePage === "ai" && (
            <section className="ai-page">
              <div className="page-title">
                <div>
                  <span className="section-label">INTELLIGENCE</span>
                  <h1>AI Buddy</h1>
                  <p>
                    Ask questions about your academic information.
                  </p>
                </div>
              </div>

              <div className="chat-container">
                <div className="chat-header">
                  <div className="ai-logo">
                    <Sparkles size={20} />
                  </div>
                  <div>
                    <strong>CampusPulse AI</strong>
                    <span>Grounded in your saved notices</span>
                  </div>
                  <div className="online-dot" />
                </div>

                <div className="messages">
                  {messages.map((message, index) => (
                    <div
                      className={`message ${
                        message.role === "user" ? "user" : "assistant"
                      }`}
                      key={index}
                    >
                      {message.role === "assistant" && (
                        <div className="message-icon">
                          <Sparkles size={14} />
                        </div>
                      )}
                      <div>{message.text}</div>
                    </div>
                  ))}

                  {chatLoading && (
                    <div className="message assistant">
                      <div className="message-icon">
                        <Sparkles size={14} />
                      </div>
                      <div className="typing">
                        <i />
                        <i />
                        <i />
                      </div>
                    </div>
                  )}
                </div>

                <div className="chat-suggestions">
                  <button
                    onClick={() =>
                      askAI("What is my nearest deadline?")
                    }
                  >
                    Nearest deadline
                  </button>
                  <button
                    onClick={() =>
                      askAI("What should I prioritize today?")
                    }
                  >
                    What should I prioritize?
                  </button>
                  <button
                    onClick={() =>
                      askAI("What are my upcoming exams?")
                    }
                  >
                    Upcoming exams
                  </button>
                </div>

                <div className="chat-input">
                  <input
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") askAI();
                    }}
                    placeholder="Ask anything about your academic schedule..."
                  />

                  <button onClick={() => askAI()}>
                    <Send size={18} />
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setShowAdd(false)}
            >
              <X size={19} />
            </button>

            <div className="modal-icon">
              <Upload size={22} />
            </div>

            <span className="section-label">NEW NOTICE</span>
            <h2>Add academic notice</h2>
            <p>
              Paste the notice below and CampusPulse will extract its
              important information automatically.
            </p>

            <textarea
              value={noticeText}
              onChange={(e) => setNoticeText(e.target.value)}
              placeholder="Paste your college notice here..."
            />

            <button
              className="analyze-button"
              onClick={addNotice}
              disabled={uploading}
            >
              {uploading ? (
                "Analyzing..."
              ) : (
                <>
                  <Sparkles size={17} />
                  Analyze with Gemini
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {selectedTask && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedTask(null)}
        >
          <div
            className="modal detail-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedTask(null)}
            >
              <X size={19} />
            </button>

            <div className="detail-top">
              <div className="category-large">
                {categoryIcon(selectedTask.category)}
              </div>

              <div>
                <span className="section-label">
                  {selectedTask.category?.toUpperCase()}
                </span>
                <h2>{selectedTask.title}</h2>
              </div>
            </div>

            <div className="risk-banner">
              <div>
                <span>DEADLINE RISK</span>
                <strong>
                  {selectedTask.risk.icon} {selectedTask.score}/100
                </strong>
              </div>

              <div>
                <span>{selectedTask.risk.label}</span>
                <strong>
                  {selectedTask.days > 0
                    ? `${selectedTask.days} days left`
                    : "Deadline passed"}
                </strong>
              </div>
            </div>

            <h3>Why is this important?</h3>

            <div className="reason-list">
              <div>
                <CheckCircle2 size={17} />
                Deadline proximity is being monitored
              </div>

              {selectedTask.category === "internship" && (
                <div>
                  <CheckCircle2 size={17} />
                  Internship applications are high-priority academic
                  opportunities
                </div>
              )}

              <div>
                <CheckCircle2 size={17} />
                This activity contributes to your overall workload
              </div>
            </div>

            <h3>Suggested action plan</h3>

            <div className="dependency">
              <div className="dependency-node">
                <span>1</span>
                Review requirements
              </div>
              <ChevronRight />
              <div className="dependency-node">
                <span>2</span>
                Prepare documents
              </div>
              <ChevronRight />
              <div className="dependency-node">
                <span>3</span>
                Complete task
              </div>
            </div>

            <button
              className="complete-button"
              onClick={() => {
                toggleComplete(selectedTask.id);
                setSelectedTask(null);
              }}
            >
              <CheckCircle2 size={17} />
              {selectedTask.done
                ? "Mark as pending"
                : "Mark as completed"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ icon, title, value, subtitle, danger }) {
  return (
    <div className="stat">
      <div className={`stat-icon ${danger ? "danger" : ""}`}>
        {icon}
      </div>

      <div>
        <span>{title}</span>
        <strong>{value}</strong>
        <small>{subtitle}</small>
      </div>
    </div>
  );
}

function TaskCard({ task, onClick, onComplete, large }) {
  return (
    <div className={`task-card ${large ? "large" : ""}`}>
      <button
        className={`task-check ${task.done ? "checked" : ""}`}
        onClick={(e) => {
          e.stopPropagation();
          onComplete();
        }}
      >
        {task.done && <CheckCircle2 size={18} />}
      </button>

      <div
        className="task-main"
        onClick={onClick}
      >
        <div className="task-heading">
          <span className="category">
            {categoryIcon(task.category)}{" "}
            {task.category}
          </span>

          <span className={`risk-badge ${task.risk.className}`}>
            {task.risk.icon} {task.risk.label}
          </span>
        </div>

        <h3 className={task.done ? "done-title" : ""}>
          {task.title}
        </h3>

        <p>{task.summary}</p>

        <div className="task-footer">
          <span>
            <CalendarDays size={14} />
            {formatDate(task.deadline)}
          </span>

          <span>
            <Clock3 size={14} />
            {task.days > 0
              ? `${task.days} days remaining`
              : "Overdue"}
          </span>

          <span className="risk-number">
            Risk {task.score}/100
          </span>
        </div>
      </div>
    </div>
  );
}
