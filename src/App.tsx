import { useEffect, useMemo, useState } from "react";
import type { Task } from "./types";
import { loadTasks, saveTasks } from "./storage";

/**
 * Genera un ID único para cada tarea
 */
function generateId(): string {
  return crypto.randomUUID?.() ?? Math.random().toString(36).substring(2, 11);
}

export default function App() {
  // Estado: cargar tareas desde LocalStorage al iniciar
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());
  const [inputValue, setInputValue] = useState("");

  // Persistir tareas automáticamente cuando cambian
  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  // Calcular estadísticas
  const completedCount = useMemo(() => tasks.filter(t => t.done).length, [tasks]);

  /**
   * Agregar nueva tarea
   */
  function addTask() {
    const title = inputValue.trim();
    if (!title) return;

    const newTask: Task = {
      id: generateId(),
      title,
      done: false,
      createdAt: Date.now(),
    };

    setTasks(prev => [newTask, ...prev]);
    setInputValue("");
  }

  /**
   * Alternar completado/pendiente
   */
  function toggleTask(id: string) {
    setTasks(prev => 
      prev.map(task => 
        task.id === id 
          ? { ...task, done: !task.done } 
          : task
      )
    );
  }

  /**
   * Eliminar tarea
   */
  function deleteTask(id: string) {
    setTasks(prev => prev.filter(task => task.id !== id));
  }

  /**
   * Limpiar tareas completadas
   */
  function clearCompleted() {
    setTasks(prev => prev.filter(task => !task.done));
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>📝 PWA Task Manager</h1>
        <p style={styles.subtitle}>
          {tasks.length} {tasks.length === 1 ? 'tarea' : 'tareas'} · 
          {' '}{completedCount} {completedCount === 1 ? 'completada' : 'completadas'}
        </p>
        <div style={styles.badge}>
          <span>✨ Offline Ready</span>
          <span>💾 LocalStorage</span>
        </div>
      </header>

      <div style={styles.inputContainer}>
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addTask()}
          placeholder="Nueva tarea..."
          style={styles.input}
        />
        <button onClick={addTask} style={styles.addButton}>
          Agregar
        </button>
      </div>

      {tasks.length > 0 && (
        <div style={styles.actions}>
          <button onClick={clearCompleted} style={styles.clearButton}>
            🗑️ Limpiar completadas
          </button>
        </div>
      )}

      <ul style={styles.taskList}>
        {tasks.length === 0 ? (
          <li style={styles.emptyState}>
            No hay tareas. ¡Agrega una nueva!
          </li>
        ) : (
          tasks.map(task => (
            <li key={task.id} style={styles.taskItem}>
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => toggleTask(task.id)}
                style={styles.checkbox}
              />
              <span style={{
                ...styles.taskTitle,
                textDecoration: task.done ? "line-through" : "none",
                opacity: task.done ? 0.5 : 1,
              }}>
                {task.title}
              </span>
              <button
                onClick={() => deleteTask(task.id)}
                style={styles.deleteButton}
              >
                ✕
              </button>
            </li>
          ))
        )}
      </ul>

      <footer style={styles.footer}>
        <small style={styles.footerText}>
          💡 <strong>Tip:</strong> Prueba el modo offline en DevTools → Application → Service Workers
        </small>
        <small style={styles.footerText}>
          🔧 React + Vite + TypeScript | 🐳 Docker + Nginx
        </small>
      </footer>
    </div>
  );
}

// Estilos en línea para simplicidad (puede separarse a CSS modules)
const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: "720px",
    margin: "0 auto",
    padding: "24px 16px",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif",
    minHeight: "100vh",
    backgroundColor: "#0f172a",
    color: "#e2e8f0",
  },
  header: {
    textAlign: "center",
    marginBottom: "32px",
  },
  title: {
    fontSize: "2.5rem",
    fontWeight: "bold",
    margin: "0 0 8px 0",
    background: "linear-gradient(135deg, #4ade80, #3b82f6)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    backgroundClip: "text",
  },
  subtitle: {
    fontSize: "1rem",
    margin: "0 0 16px 0",
    opacity: 0.8,
  },
  badge: {
    display: "flex",
    gap: "12px",
    justifyContent: "center",
    fontSize: "0.875rem",
    opacity: 0.7,
  },
  inputContainer: {
    display: "flex",
    gap: "12px",
    marginBottom: "16px",
  },
  input: {
    flex: 1,
    padding: "14px 16px",
    fontSize: "1rem",
    border: "2px solid #1e293b",
    borderRadius: "12px",
    backgroundColor: "#1e293b",
    color: "#e2e8f0",
    outline: "none",
    transition: "border-color 0.2s",
  },
  addButton: {
    padding: "14px 24px",
    fontSize: "1rem",
    fontWeight: "600",
    border: "none",
    borderRadius: "12px",
    backgroundColor: "#4ade80",
    color: "#0f172a",
    cursor: "pointer",
    transition: "transform 0.1s, background-color 0.2s",
  },
  actions: {
    marginBottom: "16px",
  },
  clearButton: {
    padding: "10px 16px",
    fontSize: "0.875rem",
    border: "1px solid #ef4444",
    borderRadius: "8px",
    backgroundColor: "transparent",
    color: "#ef4444",
    cursor: "pointer",
    transition: "background-color 0.2s",
  },
  taskList: {
    listStyle: "none",
    padding: 0,
    margin: "0 0 32px 0",
  },
  taskItem: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "16px",
    marginBottom: "12px",
    backgroundColor: "#1e293b",
    border: "2px solid #334155",
    borderRadius: "12px",
    transition: "border-color 0.2s",
  },
  checkbox: {
    width: "20px",
    height: "20px",
    cursor: "pointer",
    accentColor: "#4ade80",
  },
  taskTitle: {
    flex: 1,
    fontSize: "1rem",
    transition: "opacity 0.2s",
  },
  deleteButton: {
    width: "32px",
    height: "32px",
    border: "none",
    borderRadius: "8px",
    backgroundColor: "#ef4444",
    color: "white",
    fontSize: "1.25rem",
    cursor: "pointer",
    transition: "background-color 0.2s",
  },
  emptyState: {
    textAlign: "center",
    padding: "48px 16px",
    opacity: 0.5,
    fontSize: "1.125rem",
  },
  footer: {
    textAlign: "center",
    padding: "24px 0",
    borderTop: "1px solid #334155",
  },
  footerText: {
    display: "block",
    margin: "8px 0",
    opacity: 0.6,
  },
};
