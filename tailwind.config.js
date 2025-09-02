/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins','sans-serif'],
        display: ['Montserrat','sans-serif']
      },
      animation: {
        in: 'in 0.6s ease-out',
        'slide-in-from-bottom-4':'slide-in-from-bottom-4 0.6s ease-out',
        gradient:'gradient 15s ease infinite',
        'fade-in-up':'fade-in-up 0.6s cubic-bezier(0.77,0,0.175,1) both',
      },
      keyframes: {
        in:{'0%':{opacity:'0',transform:'scale(0.95)'},'100%':{opacity:'1',transform:'scale(1)'}},
        'slide-in-from-bottom-4':{'0%':{opacity:'0',transform:'translateY(1rem)'},
          '100%':{opacity:'1',transform:'translateY(0)'}},
        gradient:{'0%,100%':{backgroundPosition:'0% 50%'},'50%':{backgroundPosition:'100% 50%'}},
        'fade-in-up':{'0%':{opacity:'0',transform:'translateY(32px) scale(.98)'},
          '100%':{opacity:'1',transform:'translateY(0) scale(1)'}}
      },
      backdropBlur:{ xs:'2px' },
      borderRadius:{ lg:'var(--radius)', md:'calc(var(--radius) - 2px)', sm:'calc(var(--radius) - 4px)'},
      backgroundImage: {
        // MAIN deep multi‑stop radial (bigger / brighter top center)
        'hero-radial':
          'radial-gradient(ellipse 120% 90% at 50% 0%, #7f4bff 0%, #a345cbff 10%, #a145c6ff 22%, #541d63ff 48%, #1d0f31 65%, #0d081a 85%, #06040d 100%)',
        // Soft inner vignette to pull focus
        'hero-vignette':
          'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.10) 0%, rgba(125,61,245,0.06) 25%, rgba(0,0,0,0.65) 62%, rgba(0,0,0,0.85) 100%)'
      },
      colors: {
        background:'hsl(var(--background))',
        foreground:'hsl(var(--foreground))',
        card:{ DEFAULT:'hsl(var(--card))', foreground:'hsl(var(--card-foreground))'},
        popover:{ DEFAULT:'hsl(var(--popover))', foreground:'hsl(var(--popover-foreground))'},
        primary:{ DEFAULT:'hsl(var(--primary))', foreground:'hsl(var(--primary-foreground))'},
        secondary:{ DEFAULT:'hsl(var(--secondary))', foreground:'hsl(var(--secondary-foreground))'},
        muted:{ DEFAULT:'hsl(var(--muted))', foreground:'hsl(var(--muted-foreground))'},
        accent:{ DEFAULT:'hsl(var(--accent))', foreground:'hsl(var(--accent-foreground))'},
        destructive:{ DEFAULT:'hsl(var(--destructive))', foreground:'hsl(var(--destructive-foreground))'},
        border:'hsl(var(--border))',
        input:'hsl(var(--input))',
        ring:'hsl(var(--ring))',
        chart:{ '1':'hsl(var(--chart-1))','2':'hsl(var(--chart-2))','3':'hsl(var(--chart-3))','4':'hsl(var(--chart-4))','5':'hsl(var(--chart-5))'},
        screens:{ xs:'400px'},
        sidebar:{
          DEFAULT:'hsl(var(--sidebar-background))',
          foreground:'hsl(var(--sidebar-foreground))',
          primary:'hsl(var(--sidebar-primary))',
          'primary-foreground':'hsl(var(--sidebar-primary-foreground))',
          accent:'hsl(var(--sidebar-accent))',
          'accent-foreground':'hsl(var(--sidebar-accent-foreground))',
          border:'hsl(var(--sidebar-border))',
          ring:'hsl(var(--sidebar-ring))'
        }
      }
    }
  },
  plugins:[require('tailwindcss-animate')]
};
