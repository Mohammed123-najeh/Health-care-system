# Branch Strategy Guide

This document outlines the Git branch strategy for the Health Tracker project.

## 🌿 Branch Types

### Main Branches

1. **`main`** - Production-ready code
   - Only contains stable, tested code
   - Protected branch (requires pull request)
   - Automatically deploys to production

2. **`develop`** - Integration branch for features
   - Contains the latest development changes
   - Feature branches are merged here first
   - Used for staging environment

### Supporting Branches

3. **`feature/*`** - Feature development branches
   - Format: `feature/feature-name`
   - Examples:
     - `feature/user-authentication`
     - `feature/health-dashboard`
     - `feature/prescription-management`

4. **`hotfix/*`** - Critical bug fixes for production
   - Format: `hotfix/issue-description`
   - Examples:
     - `hotfix/login-security-fix`
     - `hotfix/database-connection-error`

5. **`release/*`** - Release preparation branches
   - Format: `release/version-number`
   - Examples:
     - `release/v1.0.0`
     - `release/v1.1.0`

## 🔄 Workflow

### Feature Development

1. **Start a new feature:**
   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b feature/your-feature-name
   ```

2. **Work on your feature:**
   ```bash
   git add .
   git commit -m "feat: add user authentication"
   ```

3. **Push your feature branch:**
   ```bash
   git push origin feature/your-feature-name
   ```

4. **Create a Pull Request:**
   - Go to GitHub and create a PR from `feature/your-feature-name` to `develop`
   - Request code review
   - Merge after approval

### Hotfix Process

1. **Create hotfix branch from main:**
   ```bash
   git checkout main
   git pull origin main
   git checkout -b hotfix/issue-description
   ```

2. **Fix the issue and commit:**
   ```bash
   git add .
   git commit -m "fix: resolve critical security issue"
   ```

3. **Merge to both main and develop:**
   ```bash
   git checkout main
   git merge hotfix/issue-description
   git push origin main
   
   git checkout develop
   git merge hotfix/issue-description
   git push origin develop
   ```

## 📝 Commit Message Convention

Use conventional commits format:

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code formatting (no logic change)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

### Examples:
```bash
git commit -m "feat: add user registration form"
git commit -m "fix: resolve login validation error"
git commit -m "docs: update API documentation"
git commit -m "refactor: optimize database queries"
```

## 🚀 Release Process

1. **Create release branch:**
   ```bash
   git checkout develop
   git checkout -b release/v1.0.0
   ```

2. **Final testing and bug fixes**
3. **Merge to main:**
   ```bash
   git checkout main
   git merge release/v1.0.0
   git tag v1.0.0
   git push origin main --tags
   ```

4. **Merge back to develop:**
   ```bash
   git checkout develop
   git merge release/v1.0.0
   git push origin develop
   ```

## 🔒 Branch Protection Rules

### Main Branch
- Require pull request reviews
- Require status checks to pass
- Require branches to be up to date
- Restrict pushes to main

### Develop Branch
- Require pull request reviews
- Require status checks to pass

## 📋 Quick Commands Reference

```bash
# Check current branch
git branch

# Switch to develop
git checkout develop

# Create and switch to new feature branch
git checkout -b feature/new-feature

# Push new branch to remote
git push -u origin feature/new-feature

# Update local develop with remote changes
git checkout develop
git pull origin develop

# Merge feature branch to develop
git checkout develop
git merge feature/your-feature
git push origin develop
```
