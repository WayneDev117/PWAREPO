import type { Task } from "./types";

const STORAGE_KEY = "pwa_tasks_v1";

/**
 * Carga las tareas desde LocalStorage
 * Implementa persistencia de datos local
 */
export function loadTasks(): Task[] {
  try {
    const rawData = localStorage.getItem(STORAGE_KEY);
    if (!rawData) return [];
    
    const parsed = JSON.parse(rawData) as Task[];
    if (!Array.isArray(parsed)) return [];
    
    return parsed;
  } catch (error) {
    console.error("Error loading tasks:", error);
    return [];
  }
}

/**
 * Guarda las tareas en LocalStorage
 * Persistencia automática al modificar datos
 */
export function saveTasks(tasks: Task[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Error saving tasks:", error);
  }
}
