<!--app/components/AppFooter.vue-->
<script setup>
const colorMode = useColorMode();

const toggleDark = () => {
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark';
};

const colorModeIcon = computed(() => (colorMode.preference === 'dark' ? 'i-iconamoon-mode-dark-fill' : 'i-iconamoon-mode-light-fill'));

const themeLabel = computed(() => ({ dark: '深色', light: '浅色', system: '跟随系统' }[colorMode.preference] || ''));
</script>

<template>
  <footer class="my-5 flex items-center justify-between gap-3 px-5 text-[13px] font-semibold text-secondary-text dark:text-secondary-text-d">
    <div class="truncate">
      <a class="transition-all hover:text-black hover:dark:text-neutral-100" href="/" target="_blank">
        口感快车纯天然食材
      </a>
    </div>

    <div class="flex flex-none items-center gap-3">
      <!-- Theme -->
      <UTooltip text="切换主题" :open-delay="800">
        <button
          type="button"
          @click="toggleDark"
          class="flex h-8 items-center gap-1.5 rounded-lg p-2 transition-all bg-neutral-800/5 hover:bg-neutral-800/10 hover:text-black active:scale-95 dark:bg-white/10 hover:dark:bg-white/20 hover:dark:text-neutral-100">
          <UIcon :name="colorModeIcon" size="16" />
          <span class="capitalize leading-3">
            {{ themeLabel }}
          </span>
        </button>
      </UTooltip>
    </div>
  </footer>
</template>
