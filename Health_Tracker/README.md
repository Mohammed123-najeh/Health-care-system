# Health Tracker

A comprehensive healthcare management system built with React Native (Expo) frontend and Laravel backend.

## 📱 Project Structure

This is a monorepo containing both frontend and backend applications:

```
Health_Tracker/
├── frontend/          # React Native/Expo mobile app
│   ├── app/          # App screens and navigation
│   ├── components/   # Reusable UI components
│   ├── contexts/     # React contexts for state management
│   └── backend/      # Laravel API backend
├── docs/             # Project documentation
└── README.md
```

## 🚀 Features

### Frontend (React Native/Expo)
- User registration and authentication
- Multi-step registration process
- Health profile management
- Modern UI with NativeWind (Tailwind CSS)
- Cross-platform support (iOS, Android, Web)

### Backend (Laravel)
- RESTful API
- User authentication and authorization
- Database migrations and models
- Email verification system
- User profile management

## 🛠️ Tech Stack

### Frontend
- **React Native** - Cross-platform mobile development
- **Expo** - Development platform and tools
- **Expo Router** - File-based routing
- **NativeWind** - Tailwind CSS for React Native
- **React Navigation** - Navigation library

### Backend
- **Laravel 12** - PHP web framework
- **Mysql** - Database (development)
- **Laravel Sanctum** - API authentication
- **Laravel Mail** - Email functionality

## 📋 Prerequisites

- Node.js (v18 or higher)
- PHP (v8.2 or higher)
- Composer
- Expo CLI
- Git

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/Mohammed123-najeh/Health_Tracker.git
cd Health_Tracker
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npx expo start
```

### 3. Backend Setup
```bash
cd frontend/backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve
```

## 🌿 Branch Strategy

This project uses a feature branch workflow:

- `main` - Production-ready code
- `develop` - Integration branch for features
- `feature/*` - Feature branches (e.g., `feature/user-auth`)
- `hotfix/*` - Critical bug fixes
- `release/*` - Release preparation branches

### Creating a Feature Branch
```bash
git checkout -b feature/your-feature-name
```

## 📝 Development Guidelines

1. **Commit Messages**: Use conventional commits format
   - `feat:` for new features
   - `fix:` for bug fixes
   - `docs:` for documentation
   - `style:` for formatting
   - `refactor:` for code refactoring

2. **Code Style**: Follow the existing code patterns
3. **Testing**: Write tests for new features
4. **Documentation**: Update README and inline docs

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 👨‍💻 Author

**Mohammed Najeh**
- GitHub: [@Mohammed123-najeh](https://github.com/Mohammed123-najeh)

## 📞 Support

If you have any questions or need help, please open an issue or contact the maintainers.
