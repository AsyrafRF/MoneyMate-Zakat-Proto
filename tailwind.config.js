/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './js/app.js'],
  theme: {
    extend: {
      fontFamily: { sans: ['Plus Jakarta Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      colors: {
        money: '#1a3951', // Deep Navy
        mate: '#219cd9',  // Sky Blue
        zakat: { light: '#ecfdf5', DEFAULT: '#10b981', dark: '#047857' }
      }
    }
  }
};
