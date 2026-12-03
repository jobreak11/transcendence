# User & Administrator Guide (`USER_DOC.md`)

> **Prerequisite:** This guide assumes the project is already built, deployed, and accessible via a web browser. For deployment instructions, refer to `How to run this project.md`.

---

## 1. Administrator Login

To access administrator privileges on the live website, authenticate using the pre-configured system administrator account:

1. Navigate to the website's **Login** page.
2. Enter the **Admin Email** and **Password** defined in your environment configuration files:
   * `src/secrets`
   * `.env`
3. Submit the login form to authenticate as the administrator.

---

## 2. Accessing the System Admin Dashboard

Once logged in with an administrator account, you can reach the **System Admin (`sysadmin`)** panel using either of the following methods:

* **Direct URL:** Navigate directly to `/admin` in your browser.
* **Via UI Navigation:** Go to your **Profile Settings** and click the **Sysadmin** button.

---

## 3. Core Administration Features

From the System Admin dashboard, administrators have full control over platform entities and user progression systems:

* **User Management:** View, search, modify, or moderate registered user accounts, roles, and permissions.
* **Titles Management:** Create, edit, and assign custom user titles displayed on player profiles.
* **Trophies Management:** Configure and manage platform trophies and reward tiers.
* **Achievements Management:** Define achievement criteria, update descriptions/icons, and manage unlockable milestones.
* **Public API Management:** Oversee public API access, manage API keys/tokens, and monitor usage or rate limits.

---

## 4. Integrated Monitoring & Developer Services

The System Admin page also serves as a central hub to access integrated backend utilities, database management tools, monitoring dashboards, and API documentation:

| Service | Purpose | Access Location |
| :--- | :--- | :--- |
| **Adminer** | Web-based database management GUI for inspecting tables, running SQL queries, and managing database records. | Linked directly from the `/admin` (Sysadmin) page. |
| **Dozzle** | Real-time Docker container log viewer and monitoring. | Linked directly from the `/admin` (Sysadmin) page. |
| **RedisInsight** | GUI for inspecting, analyzing, and managing Redis in-memory data and cache. | Linked directly from the `/admin` (Sysadmin) page. |
| **Swagger / OpenAPI (`api-doc`)** | Interactive API documentation for exploring and testing backend endpoints. | Linked directly from the `/admin` (Sysadmin) page. |