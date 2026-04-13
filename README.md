📚 LibraryMS — Library Management System

A production-grade Library Management System built with Object-Oriented Design (OOD) principles and modern React architecture. This project demonstrates clean modular design, separation of concerns, and practical implementation of design patterns.

🚀 Overview

LibraryMS is a simplified yet extensible system for managing:

📖 Books
👥 Users (Students & Teachers)
🔄 Borrowing Transactions
🔔 Notifications (Observer pattern)

The system is designed to be scalable, maintainable, and easy to extend, making it a strong reference for real-world low-level design.

🧠 Key Concepts Applied
Object-Oriented Design (OOD)
Encapsulation → Each class manages its own state and behavior
Inheritance → Student and Teacher extend User
Abstraction → User is an abstract base class
Modularity → Domain, hooks, UI, and utilities are clearly separated
🏗️ Architecture
src/
├── domain/        → Core business logic (OOP)
├── constants/     → Configurations (colors, enums, tabs)
├── utils/         → Pure helper functions
├── hooks/         → State + business interaction layer
├── components/    → UI (reusable + feature-based)
└── App.jsx        → Root application
🧩 Subsystems
1. User Management
Abstract User class
Specialized classes:
Student
Teacher
Handles:
Registration
Borrow limits
Notifications
2. Book Management
Book class
Tracks:
Title, author, genre
Total and available copies
3. Borrowing System
BorrowTransaction class
Handles:
Borrowing
Returning
Due dates
Overdue detection
4. Notification System
NotificationService
Implements Observer Pattern
Users receive:
Borrow confirmations
Return confirmations
Overdue alerts
🧪 Design Patterns Used
✅ Singleton Pattern

Class: LibrarySystem

Ensures only one instance exists
Centralized state management
LibrarySystem.getInstance()
✅ Factory Pattern

Class: UserFactory

Creates users based on type
Eliminates direct object instantiation
UserFactory.create("student", id, name, email, extra)
✅ Observer Pattern (Optional but Implemented)

Class: NotificationService

Decouples notification logic
Users subscribe to updates
notificationService.subscribe(userId, callback)
⚙️ Features
👥 User Features
Add new users (Student/Teacher)
Role-based borrowing limits:
Students → 3 books
Teachers → 10 books
📚 Book Features

Add books with metadata
Track availability in real-time
Search by title, author, or genre

🔄 Borrowing Features
Borrow books (with validation)
Return books
Prevent:
Duplicate borrowing
Exceeding limits
Borrowing unavailable books

⏰ Overdue System
Automatically checks overdue books
Flags transactions
Sends notifications
🔔 Notifications

Real-time updates using Observer pattern
Logged and displayed in UI
🪝 Custom React Hooks
Hook	Responsibility
useLibraryStats	System analytics
useBooks	Book state & filtering
useUsers	User management
useBorrowing	Borrow/return logic
useNotifications	Notification stream
useToast	UI feedback
🎨 UI Components

Reusable primitives:

Button, Badge, Modal
Input, Select
Toast, StatCard
EmptyState

Feature-based tabs:

Dashboard
Books
Users
Borrowing
Notifications
📊 System Workflow
Add Users & Books
Borrow Book → Transaction Created
Due Date Assigned
Return Book → Transaction Closed
Overdue Check → Notifications Triggered
🧱 Example Flow
const lib = LibrarySystem.getInstance();

// Add user
const user = lib.addUser("student", "John Doe", "john@mail.com");

// Add book
const book = lib.addBook("Clean Code", "Robert C. Martin");

// Borrow
lib.borrowBook(user.id, book.id);

// Return
lib.returnBook(transactionId);
🧩 Extensibility

This system is designed for easy extension:

Add new user types → extend User
Add new notifications → extend NotificationService
Add persistence → integrate API or database
Add authentication → plug into user system
Add fines → extend BorrowTransaction
🎯 What This Project Demonstrates
Real-world Low-Level Design (LLD)
Practical use of Design Patterns
Clean separation of Domain vs UI
Scalable frontend architecture with React
📌 Future Improvements
Database integration (MongoDB / PostgreSQL)
Authentication & authorization
Fine/penalty system for overdue books
Admin dashboard & reporting
API layer (Node.js / Express)
👨‍💻 Author

Built as a demonstration of Object-Oriented Design + React architecture for scalable systems.