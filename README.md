# Personal Portfolio Website

This repository contains the source code for my personal portfolio website, built to showcase my skills, projects, and experience in IT support, AWS cloud architecture, and data analytics, as well as my work through Coggins Creations, LLC. The site is hosted live using GitHub Pages and features modern web development practices, accessibility standards, and interactive demonstrations.

**Live Site:** [https://acoggins2022.github.io](https://acoggins2022.github.io)

---

## About This Project

This portfolio was built from scratch and has evolved from a simple single-page resume into a comprehensive, modern web showcase. The goal was to create a clean, professional, and interactive platform that not only lists my skills but actively demonstrates them through detailed project case studies and hands-on web applications.

## Site Structure

The website is organized into a multi-page "hub and spoke" model:

* **Homepage (`index.html`):** A central landing page providing a high-level overview of my background, education, key skills, and summaries of my main projects with enhanced hero section and call-to-action buttons.
* **Project Case Study Pages:**
    * `project-navigation.html`: A deep dive into the AWS-based Indoor Navigation System project.
    * `project-planner.html`: A detailed look at the Java Daily Planner desktop application.
    * `project-compressor.html`: A showcase of my personal Video Compressor GUI project.
* **Interactive Playground (`playground.html`):** An interactive engineering lab featuring an Accessible Indoor Pathfinding Visualizer, an AWS VPC & CIDR Subnet Visualizer, ChoiceGrid decision-making tool, Statistical Calculator, and Tic-Tac-Toe game.

## Technologies Used

* **Front-End:** HTML5, CSS3, JavaScript (ES6+)
* **Data Visualization:** D3.js (v7) and Chart.js (used in ChoiceGrid)
* **Design & Layout:** Modern CSS with Flexbox and Grid, CSS Custom Properties (variables), and responsive design principles
* **Interactivity:** 
  * Intersection Observer API for scroll-based animations and active section highlighting
  * DOM manipulation and event handling for interactive applications
* **Accessibility:** ARIA labels, skip links, keyboard navigation, focus management, and semantic HTML
* **Performance:** Font preloading, lazy loading images, reduced motion support, and optimized external links
* **Hosting:** Deployed as a static site on GitHub Pages

## Key Features

### Modern Web Development
* **Dark/Light Mode Toggle:** Dark-by-default theme with persistent light/dark switching via `localStorage` and a no-flash inline initialization script
* **Progressive Enhancement:** CSS `:has()` selector and `accent-color` for modern browsers
* **Performance Optimized:** Lazy loading, font preloading, and CLS prevention
* **SEO Optimized:** Meta tags, Open Graph, Twitter Cards, and semantic HTML structure

### Accessibility & UX
* **WCAG Compliant:** Skip links, ARIA attributes, keyboard navigation, and focus management
* **Responsive Design:** Mobile-first approach with breakpoints for all device sizes
* **Keyboard Navigation:** Full keyboard accessibility with focus trapping in mobile menu
* **Reduced Motion Support:** Respects user's motion preferences

### Interactive Demonstrations
* **Accessible Indoor Pathfinding Visualizer:** Interactive grid floor-plan editor and graph search visualizer (A*, Dijkstra, BFS, Greedy Best-First) with an Accessible Mode that reroutes around stairs onto ramps/elevators
* **AWS VPC & CIDR Subnet Visualizer:** Live IPv4 CIDR calculator with a 32-bit network/host bitmask breakdown, equal subnet splitter, IP membership checker, and AWS VPC mode accounting for 5 reserved IPs per subnet
* **ChoiceGrid Decision-Maker:** Visual decision-making tool with weighted criteria scoring and D3.js treemap plus Chart.js bar and radar charts
* **Statistical Calculator:** Instant max, min, average, median, and range calculations with input validation
* **Tic-Tac-Toe Game:** Interactive game with score tracking and reset functionality

### Professional Presentation
* **Consistent Design System:** Unified navigation, footer, and styling across all pages
* **Project Case Studies:** Detailed breakdowns with problem statements, solutions, and technical diagrams
* **Enhanced Typography:** Improved readability with refined font sizing and spacing
* **Call-to-Action Elements:** Prominent resume download and project navigation buttons

## Technical Highlights

* **Modern CSS Techniques:** Custom properties, `:has()` selector, `accent-color`, and advanced selectors
* **JavaScript Best Practices:** ES6+ features, async/await, error handling, and modular code organization
* **Data Visualization:** Interactive charts and diagrams for statistical analysis
* **Cross-Browser Compatibility:** Progressive enhancement with fallbacks for older browsers
