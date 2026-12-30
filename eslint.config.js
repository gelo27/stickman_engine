// Лише те, що ламає гру: забутий імпорт, запис в імпортовану змінну, подвійні імена. Стиль не перевіряємо.
import globals from 'globals';
const rules = { 'no-undef': 'error', 'no-import-assign': 'error', 'no-const-assign': 'error', 'no-redeclare': 'error', 'no-dupe-keys': 'error', 'no-dupe-class-members': 'error' };
export default [{ files: ['js/**/*.js'], languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.browser, ...globals.audioWorklet } }, linterOptions: { reportUnusedDisableDirectives: false }, rules }];
