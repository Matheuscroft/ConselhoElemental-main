import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'
import soMobile from './scripts/postcss-so-mobile.mjs'

// The array form keeps the order: Tailwind generates, then the column rules run over everything.
export default {
  plugins: [tailwindcss(), autoprefixer(), soMobile()],
}
