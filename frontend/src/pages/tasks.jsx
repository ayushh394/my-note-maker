
import { useEffect, useState } from "react";
import styles from "../home.module.css";

function Tasks({ onTasksChange }) {
  const [tasks, setTasks] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("mynotemaker_tasks") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [taskTitle, setTaskTitle] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  useEffect(() => {
  localStorage.setItem("mynotemaker_tasks", JSON.stringify(tasks));
  onTasksChange(tasks);
}, [tasks, onTasksChange]);

  const addTask = (e) => {
    e.preventDefault();

    if (!taskTitle.trim()) return;

    setTasks((prev) => [
      ...prev,
      {
        id: Date.now(),
        title: taskTitle.trim(),
        completed: false,
      },
    ]);

    setTaskTitle("");
  };

  const toggleTask = (id) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id
          ? { ...task, completed: !task.completed }
          : task
      )
    );
  };

  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  };

  const completed = tasks.filter((task) => task.completed).length;
  const pending = tasks.length - completed;
  const progress =
    tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100);

  const filteredTasks = tasks.filter((task) => {
    if (activeFilter === "Completed") return task.completed;
    if (activeFilter === "Pending") return !task.completed;
    return true;
  });

  return (
    <section className={styles.notesSection}>
      {/* TASK SUMMARY */}
      <div className={styles.notesGrid}>
        <article className={styles.noteCard}>
          <span className={styles.noteBadge}>▢ Total Tasks</span>
          <h2>{tasks.length}</h2>
          <p>All your tasks</p>
        </article>

        <article className={styles.noteCard}>
          <span className={styles.noteBadge}>✓ Completed</span>
          <h2>{completed}</h2>
          <p>Tasks finished</p>
        </article>

        <article className={styles.noteCard}>
          <span className={styles.noteBadge}>◷ Pending</span>
          <h2>{pending}</h2>
          <p>Tasks remaining</p>
        </article>
      </div>

      {/* PROGRESS */}
      <article className={styles.createPanel}>
        <div className={styles.createHeading}>
          <div className={styles.createIcon}>✦</div>
          <div>
            <h2>Your productivity</h2>
            <p>Keep going! Every completed task counts.</p>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            margin: "18px 0 8px",
            fontSize: "14px",
          }}
        >
          <span>Task progress</span>
          <strong>{progress}%</strong>
        </div>

        <div
          style={{
            height: "10px",
            background: "#eeeaf8",
            borderRadius: "20px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${progress}%`,
              height: "100%",
              background: "linear-gradient(90deg, #7651d5, #a78bfa)",
              borderRadius: "20px",
              transition: "width 0.3s ease",
            }}
          />
        </div>
      </article>

      {/* ADD TASK */}
      <article className={styles.createPanel}>
        <div className={styles.createHeading}>
          <div className={styles.createIcon}>＋</div>
          <div>
            <h2>Create a new task</h2>
            <p>Organize your day and stay productive.</p>
          </div>
        </div>

        <form onSubmit={addTask} className={styles.noteForm}>
          <input
            className={styles.input}
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="What do you need to do?"
          />

          <div className={styles.formFooter}>
            <span className={styles.formHint}>
              ✧ One step at a time
            </span>

            <button
              className={styles.primaryButton}
              type="submit"
              disabled={!taskTitle.trim()}
            >
              Add Task +
            </button>
          </div>
        </form>
      </article>

      {/* TASK LIST */}
      <div className={styles.notesHeading}>
        <div>
          <p className={styles.eyebrow}>YOUR DAILY WORKSPACE</p>
          <h2>My Tasks ({tasks.length})</h2>
        </div>
      </div>

      <div className={styles.tabs}>
        {["All", "Pending", "Completed"].map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setActiveFilter(filter)}
            className={`${styles.tab} ${
              activeFilter === filter ? styles.tabActive : ""
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      {filteredTasks.length === 0 ? (
        <div className={styles.empty}>
          <h3>
            {tasks.length === 0
              ? "Your task list is empty"
              : `No ${activeFilter.toLowerCase()} tasks`}
          </h3>
          <p>
            {tasks.length === 0
              ? "Add your first task and get started."
              : "Try another filter to see your tasks."}
          </p>
        </div>
      ) : (
        <div className={styles.notesGrid}>
          {filteredTasks.map((task) => (
            <article className={styles.noteCard} key={task.id}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                }}
              >
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    flex: 1,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => toggleTask(task.id)}
                  />

                  <span
                    style={{
                      fontWeight: 600,
                      textDecoration: task.completed
                        ? "line-through"
                        : "none",
                      color: task.completed ? "#999" : "#29243b",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {task.title}
                  </span>
                </label>

                <button
                  type="button"
                  className={styles.deleteLink}
                  onClick={() => deleteTask(task.id)}
                >
                  Delete
                </button>
              </div>

              <p style={{ marginTop: "14px", fontSize: "12px" }}>
                {task.completed ? "✓ Completed" : "◷ Pending"}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default Tasks;
