# Namdapha House Website

A modern, visually engaging website for Namdapha House.  
Built with React, TypeScript, and Tailwind CSS, it features custom animations, a dynamic homepage, and a secure admin area.

---

## ✨ Features

- **Animated Landing Page:** Custom cloud and logo animations on load.
- **Beautiful Design:** Beach-inspired backgrounds, smooth transitions, and responsive layouts.
- **Profile Section:** Display house information, images, and highlights.
- **Events & Teams:** Showcase house council, teams, and upcoming events.
- **Resource Hub:** Centralized access to important resources and documents.
- **Secure Admin Area:** Admin pages are protected and not exposed to public users.
- **API Integration:** Connects to a backend server for dynamic content and admin management.

---

## 🛠️ Technologies Used

- **React & TypeScript**
- **Tailwind CSS**
- **Node.js/Express (API & server)**
- **JWT Authentication (for admin)**
- **Vercel (deployment)**

---

## 🚀 Getting Started

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/namdapha-house.git
   cd namdapha-house
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   - Create a `.env` file for API keys, secrets, etc.  
   - Example: `JWT_SECRET=your_secret_key`

4. **Run the development server:**
   ```bash
   npm start
   ```

---

## ⚙️ Configuration

- All site content and settings are managed in config files (see `src/config/`).
- Admin authentication is required for accessing admin pages and features.

---

## 🌐 Deployment

- Deploy the frontend to [Vercel](https://vercel.com).
- Backend/API can be deployed to Vercel serverless functions or another Node.js hosting provider.
- **Admin pages are protected and not included in the public build.**

---

## 🛡️ Security

- Admin routes/pages require authentication (JWT).
- Sensitive information is never exposed in the frontend.
- All API requests are validated server-side.

---

## 📄 License

MIT License – Free for personal and educational use.

---

**For questions or customization, contact the project maintainer.**
