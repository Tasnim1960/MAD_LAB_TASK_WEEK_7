// context/students-context.tsx

import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useState,
} from "react";
import { Student, STUDENTS } from "../data/students";
import {
  StudentsAction,
  StudentsState,
  studentsReducer,
} from "./students-reducer";

interface StudentsContextValue {
  students: StudentsState;
  dispatch: React.Dispatch<StudentsAction>;
  isLoading: boolean;
}

const StudentsContext = createContext<StudentsContextValue | null>(null);

export const ITEM_PREFIX = "@student_";
export const ORDER_KEY = "@directory_order";
export const LAST_OPENED_KEY = "@last_opened";

export function StudentsProvider({ children }: { children: React.ReactNode }) {
  const [students, dispatch] = useReducer(studentsReducer, STUDENTS);
  const [isLoading, setIsLoading] = useState(true);

  // LOAD: read each student from its own key
  // LOAD: read each student from its own key
  useEffect(() => {
    const load = async () => {
      try {
        const orderRaw = await AsyncStorage.getItem(ORDER_KEY);
        if (orderRaw) {
          const ids: string[] = JSON.parse(orderRaw);
          const pairs = await AsyncStorage.multiGet(
            ids.map((id) => ITEM_PREFIX + id),
          );
          const saved = pairs
            .filter(([, value]) => value !== null)
            .map(([, value]) => JSON.parse(value as string) as Student);
          dispatch({ type: "LOAD", payload: saved });
        }

        // Exercise 3: record when the app was opened
        await AsyncStorage.setItem(LAST_OPENED_KEY, new Date().toISOString());
      } catch (err) {
        console.error("AsyncStorage load error:", err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  // SAVE: write each student to its own key
  useEffect(() => {
    if (isLoading) return;
    const save = async () => {
      try {
        const pairs: [string, string][] = students.map((s) => [
          ITEM_PREFIX + s.id,
          JSON.stringify(s),
        ]);
        await AsyncStorage.multiSet([
          ...pairs,
          [ORDER_KEY, JSON.stringify(students.map((s) => s.id))],
        ]);

        const live = new Set(pairs.map(([key]) => key));
        const allKeys = await AsyncStorage.getAllKeys();
        const stale = allKeys.filter(
          (k) => k.startsWith(ITEM_PREFIX) && !live.has(k),
        );
        if (stale.length > 0) await AsyncStorage.multiRemove(stale);
      } catch (err) {
        console.error("AsyncStorage save error:", err);
      }
    };
    save();
  }, [students, isLoading]);

  return (
    <StudentsContext.Provider value={{ students, dispatch, isLoading }}>
      {children}
    </StudentsContext.Provider>
  );
}

export function useStudents(): StudentsContextValue {
  const ctx = useContext(StudentsContext);
  if (!ctx) throw new Error("useStudents must be inside StudentsProvider");
  return ctx;
}
