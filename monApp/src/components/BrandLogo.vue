<template>
  <span class="brand-mark" aria-hidden="true">
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="40" height="40" rx="13" fill="#14583E" />
      <path d="M20 27V15" stroke="#FFF8E9" stroke-width="2" stroke-linecap="round" />
      <path d="M19.5 20C12.2 20 9 16.4 9 11c6.6 0 10.5 2.4 10.5 9Z" fill="#E6B850" />
      <path d="M20.5 16.5C20.5 10 24.2 7 30 7c0 6.1-2.7 9.5-9.5 9.5Z" fill="#F0C667" />
      <path d="M13 29h14" stroke="#FFF8E9" stroke-width="2" stroke-linecap="round" />
      <circle cx="29.5" cy="27.5" r="3.5" fill="#DF643D" />
    </svg>
  </span>
</template>

<style scoped>
.brand-mark {
  display: inline-flex;
  flex: 0 0 32px;
  width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  vertical-align: middle;
}

.brand-mark svg {
  display: block;
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 2px 3px rgb(20 62 43 / 14%));
}
</style>
