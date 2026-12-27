export interface StructureEmitter {
  schedule: () => void;
  dispose: () => void;
}

export function createStructureEmitter({
  emit,
  toArray,
  delay = 300
}: {
  emit: (event: string, ...args: any[]) => void;
  toArray: () => any[];
  delay?: number;
}): StructureEmitter {
  let timer: ReturnType<typeof setTimeout> | null = null;

  function schedule() {
    if (timer !== null) {
      clearTimeout(timer);
    }

    timer = setTimeout(() => {
      timer = null;
      emit('update:structure', toArray());
    }, delay);
  }

  function dispose() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  return { schedule, dispose };
}
