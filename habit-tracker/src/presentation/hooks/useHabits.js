/**
 * PRESENTATION LAYER — Hook
 * useHabits — React state bridge to HabitService.
 *
 * This hook contains ZERO business logic.
 * It only:
 *   1. Instantiates the service with the concrete repository (once)
 *   2. Exposes reactive state (active/archived habits)
 *   3. Delegates all actions to HabitService methods
 *   4. Re-reads state after each mutation
 */
import { useState, useEffect, useCallback, useMemo } from 'react';
import { HabitService } from '../../application/HabitService.js';
import { LocalStorageHabitRepository } from '../../infrastructure/LocalStorageHabitRepository.js';

// Singleton repository + service (created once per app lifetime)
const repository = new LocalStorageHabitRepository();
const service = new HabitService(repository);

export function useHabits() {
  const [activeHabits, setActiveHabits] = useState([]);
  const [archivedHabits, setArchivedHabits] = useState([]);

  const refresh = useCallback(() => {
    setActiveHabits(service.getActiveHabits());
    setArchivedHabits(service.getArchivedHabits());
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const last7Days = useMemo(() => service.getLast7Days(), []);

  const addHabit = useCallback((dto) => {
    service.addHabit(dto);
    refresh();
  }, [refresh]);

  const editHabit = useCallback((id, dto) => {
    service.editHabit(id, dto);
    refresh();
  }, [refresh]);

  const completeToday = useCallback((habitId) => {
    service.completeToday(habitId);
    refresh();
  }, [refresh]);

  const archiveHabit = useCallback((id) => {
    service.archiveHabit(id);
    refresh();
  }, [refresh]);

  const unarchiveHabit = useCallback((id) => {
    service.unarchiveHabit(id);
    refresh();
  }, [refresh]);

  const resetHabit = useCallback((id) => {
    service.resetHabit(id);
    refresh();
  }, [refresh]);

  const deleteHabit = useCallback((id) => {
    service.deleteHabit(id);
    refresh();
  }, [refresh]);

  return {
    activeHabits,
    archivedHabits,
    last7Days,
    addHabit,
    editHabit,
    completeToday,
    archiveHabit,
    unarchiveHabit,
    resetHabit,
    deleteHabit,
  };
}
