# CollabTree - Interactive Comment Management System

A premium, production-ready, client-side **Interactive Comment Management System** built with zero frameworks or build tools. This project features high-fidelity nesting, simulated authentication, interactive analytics charts generated through pure SVG coordinates, responsive layouts, data backup controls, and advanced search and filtering. 

Designed to be showcase-ready for technical interviews, portfolios, and college placements at leading technology companies (TCS, Infosys, Capgemini, Accenture, Deloitte, Cognizant, etc.).

---

## 🚀 Key Features

### 🔐 Simulated Authentication & Session Management
- **Guest Login Persona Selection**: Sign-in instantly as one of the pre-configured mock roles (Developer, Designer, Admin, Moderator) using pre-packaged avatars.
- **Custom Account Creation**: Choose a custom username and role. The system generates a beautiful, deterministic, vector SVG gradient profile picture using a string-hashing algorithm.
- **Session Persistence**: Sessions are saved to browser `LocalStorage`, maintaining user log-in state across page reloads.

### 💬 Advanced Comment Threading (CRUD)
- **Arbitrary Level Reply Nesting**: Construct threads of conversation with indented reply trees. Indentation levels are automatically optimized on mobile screens to save layout space.
- **Dynamic Score System**: Upvote and downvote posts with simulated voting algorithms. Tracks state to prevent double voting.
- **Interactive Moderators Controls**: Pin key comments to the top of discussions, or report/flag offensive content. Flagged content is dynamically blurred and click-to-revealed.
- **Content Security (XSS Protection)**: Inputs are systematically escaped upon render to block script injection attacks.
- **Soft-Delete Undo Action**: Prompt-based delete confirmation modal. Deleting a comment invokes a toast banner with a **5-second Undo action** that restores the entire thread structure instantly.

### 📊 Real-Time Analytics Dashboard
- **Aggregate KPI Stats**: Visual summary cards showcasing total comments count, threads-to-replies ratio, unique user counts, average character length, and the most active contributor.
- **Dynamic Activity Charts**: A 7-day volume graph drawn completely in Vanilla JS by mapping SVG paths, gradients, grid lines, and interactive node tooltips directly from state data—**completely dependency-free** (no Chart.js needed).
- **Most Liked Spotlight**: Dynamically showcases the comment with the highest score and provides a direct deep-link into the feed.
- **Contributor Leaderboard**: A real-time leaderboard tabulating comments posted, cumulative vote scores, and average quality score.

### 🔍 Search & Filtering Sidebar
- **Double-Query Searching**: Query the active discussion thread by usernames or post keywords in real-time.
- **Sticky Filters Sidebar**: Narrow results down by pinned status or specific user handles. Active filter tags are shown dynamically with indicators to clear selections.
- **Smart Sorting**: Sort top-level threads by Newest, Oldest, or Highest Score. Nested replies are always sorted chronologically (Oldest First) to preserve conversational context.

### 🎨 Responsive Design & Premium UI/UX
- **Dual Themes**: Instant toggling between premium Sleek Dark Mode (GitHub/Discord-inspired slate theme) and Light Mode (Notion-inspired gray details) with selection persisted in LocalStorage.
- **Interactive Animations**: Micro-animations on hover, slide-in toasts, scaling modal boxes, and interactive shimmers.
- **Writing Assists**: Character counters with dynamic warning colors, and textareas that auto-expand in height as you type.
- **Keyboard Shortcuts**: Focus the main composer with `/`, submit comments with `Ctrl + Enter`, and cancel edits/replies with `Esc`.
- **Skeleton Shimmers**: Simulates network queries on initial load using shimmering card placeholders.
- **Offline Mode**: Native window listeners detect connection state. If offline, a header banner is shown, and action logs sync locally.

---

## 📁 Project Folder Structure

```
interactive-comment-management/
├── index.html                   # Main discussion forum feed
├── pages/
│   ├── login.html               # Authentication portal (Guest & Custom creation)
│   └── dashboard.html           # Real-time analytics dashboard & leaderboard
├── css/
│   ├── style.css                # Base design system, variables, components, modals
│   ├── dashboard.css            # Specific widgets layout, table & SVG chart styles
│   └── responsive.css           # Breakpoints & mobile layouts
├── js/
│   ├── app.js                   # Event delegation and state controller (Main)
│   ├── auth.js                  # Simulated session handling logic
│   ├── comments.js              # CRUD operations & score voting algorithms
│   ├── dashboard.js             # Metrics compiler & pure SVG line graph generator
│   ├── storage.js               # LocalStorage read/write wrappers & default fallback data
│   ├── utils.js                 # Relative time calculator, XSS escaping, SVG generator
│   └── data.json                # Standard mock comments database
├── README.md                    # Developer documentation & resume guide
├── LICENSE                      # MIT license file
└── .gitignore                   # IDE cache rules
```

---

## 🛠️ Technology Stack
- **Structure**: HTML5 (Semantic elements)
- **Presentation**: CSS3 (Vanilla design tokens, CSS Grid, Flexbox layouts, SVG, Animations)
- **Logic**: Vanilla ES6+ JavaScript
- **State Storage**: HTML5 Web Storage API (`localStorage`)
- **JSON Handling**: Client-side parsing and file import/export FileReader API

---

## 💻 Local Installation & Usage

No Node.js, npm, or complex build setups are required. You can launch and test this application immediately:

1. **Clone or Download** the folder contents to your computer.
2. **Open Immediately**: Double-click `index.html` in your file explorer to open the forum directly in your web browser.
   - *Note*: To prevent CORS policy errors when loading data files locally (when using the `file://` protocol), the app includes a self-healing fallback that loads default mock comments directly from memory if `fetch('js/data.json')` is blocked.
3. **Using Local Server (Recommended)**: For a full developer experience, serve the directory using a simple server extension like *Live Server* in Visual Studio Code, or run:
   ```bash
   # Using Python 3
   python -m http.server 8000
   ```
   Open `http://localhost:8000` in your browser.

---

## 🚢 Deployment

The project is fully static and client-side, making it ideal for free hosting servers:

### GitHub Pages
1. Push the project repository to GitHub.
2. Go to **Settings** > **Pages** inside the repository.
3. Set the build source to **Deploy from a branch** and select `main` (or `master`) and folder `/ (root)`.
4. Click **Save** and wait 1 minute for your live link.

### Netlify / Vercel
1. Log in to Netlify or Vercel and select **Import Project**.
2. Point to the repository.
3. Leave Build Command and Output Directory **blank** (static defaults).
4. Click **Deploy**.

---

## 📝 Placement Resume Points (Copy-Paste Ready)

If you are a student preparing for campus placements, you can highlight this project on your resume with these technical bullet points:

- **Modular State & CRUD Engineering**: Architected an interactive discussion tree system in Vanilla JS using a flat data model structured with recursive ID referencing, enabling nested replies and robust CRUD controls.
- **HTML5 Web Storage & Offline Support**: Formulated persistent state mechanisms with LocalStorage to cache theme variables, vote states, and user sessions. Implemented network listeners to show an offline synchronization status.
- **High-Performance Event Delegation**: Decreased DOM memory overhead and layout reflow limits by registering event delegation listeners at parent feed containers rather than binding handlers to individual comment nodes.
- **Dependency-Free SVG Coordinates Mapping**: Engineered a lightweight, dynamic analytics dashboard using vanilla JS calculations to plot data arrays as SVG polylines and fill gradients, eliminating bulky third-party chart libraries.
- **Robust UI/UX & Security Standards**: Safeguarded the application against XSS (Cross-Site Scripting) threats with HTML encoders, and optimized layouts using CSS grid-shifting media queries (320px to 1440px+).

---

## 📄 License
This project is open-source and licensed under the [MIT License](LICENSE).
