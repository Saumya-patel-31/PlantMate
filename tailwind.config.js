/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Earthy green / warm off-white palette
        forest: '#2D6A4F',
        leaf: '#52B788',
        sage: '#95D5B2',
        cream: '#F8F4EF',
        bark: '#40342B',
        // Status colors
        healthy: '#52B788',
        attention: '#E9C46A',
        critical: '#E76F51',
      },
      fontFamily: {
        sans: ['DMSans_400Regular'],
        medium: ['DMSans_500Medium'],
        semibold: ['DMSans_700Bold'],
        display: ['PlayfairDisplay_600SemiBold'],
        'display-bold': ['PlayfairDisplay_700Bold'],
      },
    },
  },
  plugins: [],
};
