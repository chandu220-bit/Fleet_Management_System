# 🚚 Fleet Management System

A Software Engineering project documentation repository for a **web-based Fleet Management System** — an application designed to help organisations manage vehicles, drivers, trips, and maintenance records from a single centralised platform.

## 📌 Overview

The Fleet Management System brings vehicle records, driver information, trip coordination, and maintenance tracking into one proposed application. Fleet Managers can register vehicles and drivers, assign trips based on availability, track maintenance schedules, and generate operational reports — all while enforcing role-based access control.

This repository contains the complete Software Engineering project document, covering the entire project lifecycle from problem definition through deployment and testing.

## ✨ Key Features (Proposed System)

- **Driver & Vehicle Management** — registration, profiles, and status tracking
- **Trip Management** — creation, assignment, and progress updates with availability checks
- **Maintenance Tracking** — service schedules, repair history, and due-date alerts
- **Role-Based Access Control** — Fleet Manager, Driver, Administrator, Maintenance Staff, Management
- **Reporting** — operational and financial reports filtered by date, vehicle, or driver
- **Authentication & Security** — secure sessions, password hashing, HTTPS

## 📂 Document Contents

| Section | Description |
|---|---|
| 1–2 | Project Overview & Communication Phase (problem statement, stakeholders) |
| 3 | Planning Phase (objectives, scope, tech stack, schedule, risks) |
| 4 | System Modelling — Use Case, Class, ER, Sequence & Activity Diagrams |
| 5–6 | Construction Phase & Deployment Plan |
| 7–8 | Conclusion & Future Enhancements |
| 9–10 | Functional & Non-Functional Requirements |
| 11–12 | Database Design / Data Dictionary & UI Design |
| 13–16 | Security, Implementation Approach, Testing Strategy, Maintenance Procedures |
| 17–20 | Benefits, Limitations, Future Scope, Glossary, References |

## 🛠️ Proposed Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js / HTML, CSS, JavaScript |
| Backend | Node.js with Express.js |
| Database | MySQL or Firebase Firestore |
| Authentication | Firebase Auth / server-side sessions |
| Testing | Manual test cases, Postman |
| Version Control | Git & GitHub |

## 🗂️ Database Entities

`USER` · `DRIVER` · `VEHICLE` · `TRIP` · `DOCUMENT` · `MAINTENANCE` · `EXPENSE_BILL` · `FUEL_LOG` · `GPS_LOG`

Each entity is linked via primary/foreign keys (e.g., `TRIP` references `DRIVER_ID` and `VEHICLE_ID`) to maintain referential integrity across vehicle, driver, and trip records.

## 📊 Diagrams Included

- Use Case Diagram (actors: Driver, Dispatcher, Fleet Manager, Maintenance Staff, Accountant, Administrator)
- Class Diagram
- Entity–Relationship (ER) Diagram
- Sequence Diagram — Trip Assignment
- Activity Diagram — Assign a Vehicle to a Trip
- System Architecture Diagram

## 🚧 Project Status

This is an **academic/proposed design document** — a Software Engineering project artifact, not a fully implemented application. Features listed under "Future Enhancements" (GPS tracking, mobile app, predictive maintenance) are not part of the initial scope.

## 📄 License

This project is for educational purposes as part of an Activity Based Learning assignment.
