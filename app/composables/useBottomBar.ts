// app/composables/useBottomBar.ts
import { useScroll } from '@vueuse/core';

const barVisible = ref(true);
const searchOpen = ref(false);

export function useBottomBar() {
  if (import.meta.client) {
    const { y } = useScroll(window);
    let lastY = 0;
    let initialized = false;

    watch(y, newY => {
      if (!initialized) {
        initialized = true;
        lastY = newY;
        return;
      }

      const delta = newY - lastY;
      const doc = document.documentElement;
      const distanceToBottom = doc.scrollHeight - (newY + window.innerHeight);

      if (newY < 80) {
        barVisible.value = true;
        lastY = newY;
        return;
      }

      if (distanceToBottom < 120) {
        lastY = newY;
        return;
      }

      if (delta > 40) {
        barVisible.value = false;
        lastY = newY;
        return;
      }

      if (delta < -40) {
        barVisible.value = true;
        lastY = newY;
        return;
      }
    });
  }

  return { barVisible, searchOpen };
}