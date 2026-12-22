
/* =========================================
   RISHU KUSHWAHA - PORTFOLIO JAVASCRIPT
   HTML + CSS + VANILLA JAVASCRIPT
========================================= */


/* =========================================
   1. CONFIGURATION
========================================= */

const CONFIG = {
    githubUsername: "Rishu-Kushwaha",

    githubRepository:
        "https://github.com/Rishu-Kushwaha/Front-End-Web-Development-Code",

    contactEmail: "rishukushwaha542@gmail.com",

    education: [
        {
            title: "Add Your Course / Qualification",
            institution: "Add Your Institution Name",
            date: "Add Year or Duration",
            description: "Add your genuine education details here."
        }
    ],

    testimonials: []
};


/* =========================================
   2. PROJECT DATA
========================================= */

const projects = [
    {
        name: "BMI Calculator",
        category: "utility",
        icon: "⚖️",
        art: "art-blue",
        description: "A browser-based BMI calculator.",
        details: "A front-end BMI calculator project built using web technologies.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Calendar",
        category: "utility",
        icon: "📅",
        art: "art-purple",
        description: "An interactive calendar interface.",
        details: "A calendar project with a front-end user interface.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Drag and Drop",
        category: "creative",
        icon: "🖱️",
        art: "art-cyan",
        description: "An interactive drag-and-drop experience.",
        details: "A project demonstrating browser drag-and-drop functionality.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Expense Tracker",
        category: "productivity",
        icon: "💰",
        art: "art-green",
        description: "An expense tracking interface.",
        details: "A project for managing and tracking expenses.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Games Collection",
        category: "games",
        icon: "🎮",
        art: "art-purple",
        description: "A collection of browser mini-games.",
        details: "A collection of interactive browser-based games.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Image Brightness Adjuster",
        category: "creative",
        icon: "🌅",
        art: "art-orange",
        description: "An image brightness adjustment project.",
        details: "A browser-based interface for image brightness adjustment.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Advanced Stopwatch",
        category: "utility",
        icon: "⏱️",
        art: "art-blue",
        description: "An interactive stopwatch.",
        details: "A stopwatch application built using JavaScript.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Online Gift Store",
        category: "creative",
        icon: "🎁",
        art: "art-pink",
        description: "An online gift store interface.",
        details: "A front-end shopping website concept.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Password Generator",
        category: "utility",
        icon: "🔐",
        art: "art-dark",
        description: "A password generator application.",
        details: "A JavaScript-based password generation interface.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Password Strength Tester",
        category: "utility",
        icon: "🛡️",
        art: "art-green",
        description: "A password strength checking interface.",
        details: "A front-end password strength testing project.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Photo Video Editor",
        category: "creative",
        icon: "📸",
        art: "art-purple",
        description: "A photo and video editing interface.",
        details: "A browser-based media editing project.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "QR Code Generator",
        category: "utility",
        icon: "▦",
        art: "art-cyan",
        description: "A QR code generator.",
        details: "A QR code generation interface.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Registration Form",
        category: "productivity",
        icon: "📝",
        art: "art-blue",
        description: "A registration form interface.",
        details: "A form project demonstrating front-end form design.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Reminder",
        category: "productivity",
        icon: "🔔",
        art: "art-orange",
        description: "A reminder application.",
        details: "A browser-based reminder project.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Screen Recorder",
        category: "utility",
        icon: "🎥",
        art: "art-red",
        description: "A screen recording interface.",
        details: "A project exploring browser screen recording.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Text to Emoji Converter",
        category: "creative",
        icon: "😀",
        art: "art-orange",
        description: "A text-to-emoji converter.",
        details: "A text conversion project.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "Text to Speech Converter",
        category: "utility",
        icon: "🔊",
        art: "art-cyan",
        description: "A text-to-speech interface.",
        details: "A project using browser speech capabilities.",
        tags: ["HTML", "CSS", "JavaScript"]
    },
    {
        name: "To-Do List",
        category: "productivity",
        icon: "✅",
        art: "art-green",
        description: "A task management application.",
        details: "A browser-based task management project.",
        tags: ["HTML", "CSS", "JavaScript"]
    }
];


/* =========================================
   3. SAFE DOM HELPERS
========================================= */

const $ = selector => document.querySelector(selector);

const $$ = selector => document.querySelectorAll(selector);

function setText(selector, value) {
    const element = $(selector);
    if (element) element.textContent = value;
}

function addListener(element, event, callback) {
    if (element) {
        element.addEventListener(event, callback);
    }
}


/* =========================================
   4. PRELOADER
========================================= */

window.addEventListener("load", () => {
    const preloader = $("#preloader");

    if (preloader) {
        setTimeout(() => {
            preloader.classList.add("hide");
        }, 450);
    }
});


/* =========================================
   5. CUSTOM CURSOR
========================================= */

const cursorDot = $("#cursorDot");
const cursorOutline = $("#cursorOutline");

const hasFinePointer = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
).matches;

if (hasFinePointer && cursorDot && cursorOutline) {
    let mouseX = 0;
    let mouseY = 0;
    let outlineX = 0;
    let outlineY = 0;

    document.addEventListener("mousemove", event => {
        mouseX = event.clientX;
        mouseY = event.clientY;

        cursorDot.style.left = `${mouseX}px`;
        cursorDot.style.top = `${mouseY}px`;
    });

    function animateCursor() {
        outlineX += (mouseX - outlineX) * 0.18;
        outlineY += (mouseY - outlineY) * 0.18;

        cursorOutline.style.left = `${outlineX}px`;
        cursorOutline.style.top = `${outlineY}px`;

        requestAnimationFrame(animateCursor);
    }

    animateCursor();

    document.addEventListener("mouseover", event => {
        if (event.target.closest("a, button, input, textarea")) {
            cursorOutline.classList.add("hover");
        }
    });

    document.addEventListener("mouseout", event => {
        if (event.target.closest("a, button, input, textarea")) {
            cursorOutline.classList.remove("hover");
        }
    });
}


/* =========================================
   6. MOBILE NAVIGATION
========================================= */

const menuToggle = $("#menuToggle");
const navLinks = $("#navLinks");

function closeMenu() {
    if (!navLinks || !menuToggle) return;

    navLinks.classList.remove("show");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
}

addListener(menuToggle, "click", () => {
    if (!navLinks) return;

    const isOpen = navLinks.classList.toggle("show");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation menu" : "Open navigation menu"
    );
});

$$(".nav-link").forEach(link => {
    link.addEventListener("click", closeMenu);
});

document.addEventListener("click", event => {
    if (
        navLinks &&
        menuToggle &&
        !navLinks.contains(event.target) &&
        !menuToggle.contains(event.target)
    ) {
        closeMenu();
    }
});


/* =========================================
   7. DARK / LIGHT THEME
========================================= */

const themeToggle = $("#themeToggle");

function updateThemeIcon() {
    if (!themeToggle) return;

    const isLight = document.body.classList.contains("light-theme");

    themeToggle.textContent = isLight ? "☾" : "☀";

    themeToggle.setAttribute(
        "aria-label",
        isLight ? "Switch to dark theme" : "Switch to light theme"
    );
}

try {
    if (localStorage.getItem("rishu-theme") === "light") {
        document.body.classList.add("light-theme");
    }
} catch (error) {
    console.warn("Theme storage unavailable.");
}

updateThemeIcon();

addListener(themeToggle, "click", () => {
    document.body.classList.toggle("light-theme");

    const theme = document.body.classList.contains("light-theme")
        ? "light"
        : "dark";

    try {
        localStorage.setItem("rishu-theme", theme);
    } catch (error) {
        console.warn("Could not save theme.");
    }

    updateThemeIcon();
});


/* =========================================
   8. TYPING ANIMATION
========================================= */

const typingText = $("#typingText");

const typingWords = [
    "creative websites.",
    "interactive UIs.",
    "browser mini-games.",
    "digital experiences."
];

let wordIndex = 0;
let charIndex = 0;
let deleting = false;

function typeAnimation() {
    if (!typingText) return;

    const word = typingWords[wordIndex];

    charIndex += deleting ? -1 : 1;

    typingText.textContent = word.substring(0, charIndex);

    let delay = deleting ? 45 : 85;

    if (!deleting && charIndex === word.length) {
        deleting = true;
        delay = 1300;
    } else if (deleting && charIndex === 0) {
        deleting = false;
        wordIndex = (wordIndex + 1) % typingWords.length;
        delay = 400;
    }

    setTimeout(typeAnimation, delay);
}

typeAnimation();


/* =========================================
   9. PROJECT RENDERING
========================================= */

const projectsGrid = $("#projectsGrid");
const noResults = $("#noResults");

const repositoryURL = CONFIG.githubRepository;

function renderProjects(list) {
    if (!projectsGrid) return;

    projectsGrid.innerHTML = "";

    if (noResults) {
        noResults.hidden = list.length > 0;
    }

    list.forEach(project => {
        const originalIndex = projects.indexOf(project);

        const card = document.createElement("article");

        card.className = "project-card reveal";

        const art = document.createElement("div");
        art.className = `project-art ${project.art}`;

        const emoji = document.createElement("span");
        emoji.className = "project-emoji";
        emoji.textContent = project.icon;

        art.appendChild(emoji);

        const content = document.createElement("div");
        content.className = "project-content";

        const category = document.createElement("span");
        category.className = "project-category";
        category.textContent = project.category;

        const heading = document.createElement("h3");
        heading.textContent = project.name;

        const description = document.createElement("p");
        description.textContent = project.description;

        const tags = document.createElement("div");
        tags.className = "project-tags";

        project.tags.forEach(tag => {
            const span = document.createElement("span");
            span.textContent = tag;
            tags.appendChild(span);
        });

        const actions = document.createElement("div");
        actions.className = "project-actions";

        const detailsButton = document.createElement("button");
        detailsButton.className = "project-link details-button";
        detailsButton.textContent = "Project Details ↗";
        detailsButton.dataset.project = originalIndex;

        const githubLink = document.createElement("a");
        githubLink.className = "project-link";
        githubLink.href = repositoryURL;
        githubLink.target = "_blank";
        githubLink.rel = "noopener noreferrer";
        githubLink.textContent = "GitHub ↗";

        actions.append(detailsButton, githubLink);

        content.append(
            category,
            heading,
            description,
            tags,
            actions
        );

        card.append(art, content);

        projectsGrid.appendChild(card);

        requestAnimationFrame(() => {
            card.classList.add("show");
        });
    });
}

renderProjects(projects);


/* =========================================
   10. PROJECT FILTER AND SEARCH
========================================= */

let currentFilter = "all";

function filterProjects() {
    const searchInput = $("#projectSearch");

    const query = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    const filtered = projects.filter(project => {
        const matchesCategory =
            currentFilter === "all" ||
            project.category === currentFilter;

        const searchableText = [
            project.name,
            project.description,
            project.details,
            project.tags.join(" ")
        ].join(" ").toLowerCase();

        return matchesCategory && searchableText.includes(query);
    });

    renderProjects(filtered);
}

$$(".filter-btn").forEach(button => {
    button.addEventListener("click", () => {
        $$(".filter-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        currentFilter = button.dataset.filter || "all";

        filterProjects();
    });
});

addListener($("#projectSearch"), "input", filterProjects);


/* =========================================
   11. PROJECT DETAILS MODAL
========================================= */

const projectModal = $("#projectModal");
const modalTitle = $("#modalTitle");
const modalDescription = $("#modalDescription");
const modalTags = $("#modalTags");
const modalGithub = $("#modalGithub");

function openProjectModal(project) {
    if (!projectModal || !project) return;

    if (modalTitle) modalTitle.textContent = project.name;

    if (modalDescription) {
        modalDescription.textContent = project.details;
    }

    if (modalTags) {
        modalTags.innerHTML = "";

        project.tags.forEach(tag => {
            const span = document.createElement("span");
            span.textContent = tag;
            modalTags.appendChild(span);
        });
    }

    if (modalGithub) {
        modalGithub.href = repositoryURL;
    }

    projectModal.classList.add("open");
    projectModal.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";

    $("#modalClose")?.focus();
}

function closeProjectModal() {
    if (!projectModal) return;

    projectModal.classList.remove("open");
    projectModal.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";
}

addListener(projectsGrid, "click", event => {
    const button = event.target.closest(".details-button");

    if (!button) return;

    const project = projects[Number(button.dataset.project)];

    openProjectModal(project);
});

addListener($("#modalClose"), "click", closeProjectModal);
addListener($("#modalBackdrop"), "click", closeProjectModal);

document.addEventListener("keydown", event => {
    if (
        event.key === "Escape" &&
        projectModal?.classList.contains("open")
    ) {
        closeProjectModal();
    }
});


/* =========================================
   12. GITHUB LIVE STATISTICS
========================================= */

async function loadGitHubStats() {
    const username = CONFIG.githubUsername;
    const status = $("#githubStatus");

    try {
        const response = await fetch(
            `https://api.github.com/users/${encodeURIComponent(username)}`
        );

        if (!response.ok) {
            throw new Error(`GitHub API error: ${response.status}`);
        }

        const user = await response.json();

        setText("#githubName", user.name || username);
        setText("#githubUsername", `@${user.login}`);
        setText(
            "#githubBio",
            user.bio || "Front-end development and web projects."
        );

        setText("#repoCount", user.public_repos);
        setText("#followerCount", user.followers);
        setText("#followingCount", user.following);
        setText("#gistCount", user.public_gists);

        $$(".github-avatar").forEach(img => {
            img.src = user.avatar_url;
            img.alt = `${username} GitHub profile picture`;
        });

        if (status) {
            status.textContent = "GitHub profile data loaded successfully.";
        }
    } catch (error) {
        console.error("GitHub statistics error:", error);

        if (status) {
            status.textContent =
                "GitHub statistics could not load. Please try again later.";
        }
    }
}

loadGitHubStats();


/* =========================================
   13. EDUCATION TIMELINE
========================================= */

function renderEducation() {
    const timeline = $("#educationTimeline");

    if (!timeline) return;

    timeline.innerHTML = "";

    CONFIG.education.forEach(item => {
        const article = document.createElement("article");
        article.className = "timeline-item reveal";

        const dot = document.createElement("span");
        dot.className = "timeline-dot";

        const card = document.createElement("div");
        card.className = "timeline-card";

        const date = document.createElement("span");
        date.className = "timeline-date";
        date.textContent = item.date;

        const title = document.createElement("h3");
        title.textContent = item.title;

        const institution = document.createElement("p");
        institution.className = "institution";
        institution.textContent = item.institution;

        const description = document.createElement("p");
        description.className = "description";
        description.textContent = item.description;

        card.append(date, title, institution, description);
        article.append(dot, card);

        timeline.appendChild(article);

        article.classList.add("show");
    });
}

renderEducation();


/* =========================================
   14. ANIMATED SKILL BARS
========================================= */

if ("IntersectionObserver" in window) {
    const skillObserver = new IntersectionObserver(
        (entries, observer) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;

                const fill = entry.target.querySelector(".skill-fill");
                const value = entry.target.querySelector(".skill-value");

                if (!fill) return;

                const level = Math.min(
                    100,
                    Math.max(0, Number(fill.dataset.level) || 0)
                );

                fill.style.width = `${level}%`;

                if (value) {
                    value.textContent = `${level}%`;
                }

                observer.unobserve(entry.target);
            });
        },
        { threshold: 0.4 }
    );

    $$(".skill-card").forEach(card => {
        skillObserver.observe(card);
    });
}


/* =========================================
   15. TESTIMONIALS
========================================= */

function renderTestimonials() {
    const grid = $("#testimonialsGrid");

    if (!grid) return;

    grid.innerHTML = "";

    if (CONFIG.testimonials.length === 0) {
        const empty = document.createElement("div");

        empty.className = "testimonial-empty";
        empty.textContent =
            "Genuine testimonials will be added here when available.";

        grid.appendChild(empty);
        return;
    }

    CONFIG.testimonials.forEach(item => {
        const card = document.createElement("article");
        card.className = "testimonial-card glass-card";

        const quote = document.createElement("div");
        quote.className = "testimonial-quote";
        quote.textContent = "“";

        const message = document.createElement("p");
        message.textContent = item.message;

        const name = document.createElement("h3");
        name.textContent = item.name;

        const role = document.createElement("small");
        role.textContent = item.role;

        card.append(quote, message, name, role);
        grid.appendChild(card);
    });
}

renderTestimonials();


/* =========================================
   16. RESUME DOWNLOAD
========================================= */

addListener($("#downloadResume"), "click", () => {
    const resumeHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Rishu Kushwaha - Resume</title>
<style>
body {
    max-width: 800px;
    margin: 40px auto;
    padding: 25px;
    color: #1e293b;
    font-family: Arial, sans-serif;
    line-height: 1.7;
}
h1 { margin-bottom: 5px; }
h2 {
    margin-top: 25px;
    border-bottom: 1px solid #cbd5e1;
}
a { color: #0369a1; }
.muted { color: #64748b; }
@media print {
    body { margin: 0; }
}
</style>
</head>
<body>

<h1>Rishu Kushwaha</h1>
<p class="muted">Aspiring Front-End Web Developer</p>

<p>
GitHub:
<a href="https://github.com/Rishu-Kushwaha">
github.com/Rishu-Kushwaha
</a>
</p>

<h2>Professional Summary</h2>
<p>
Aspiring front-end web developer interested in creating
responsive websites and interactive interfaces using
HTML, CSS and JavaScript.
</p>

<h2>Technical Skills</h2>
<p>HTML5 | CSS3 | JavaScript | Git | GitHub | VS Code</p>

<h2>Projects</h2>
<ul>
${projects.map(project => `<li>${project.name}</li>`).join("")}
</ul>

<h2>Education</h2>
${CONFIG.education.map(item => `
<p><strong>${item.title}</strong></p>
<p>${item.institution} - ${item.date}</p>
<p>${item.description}</p>
`).join("")}

<h2>Contact</h2>
<p>${CONFIG.contactEmail}</p>

</body>
</html>`;

    const blob = new Blob(
        [resumeHTML],
        { type: "text/html;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "Rishu-Kushwaha-Resume.html";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
});


/* =========================================
   17. CONTACT FORM
========================================= */

const contactForm = $("#contactForm");
const formStatus = $("#formStatus");

addListener(contactForm, "submit", event => {
    event.preventDefault();

    if (!contactForm.reportValidity()) return;

    if (
        !CONFIG.contactEmail ||
        CONFIG.contactEmail === "rishukushwaha542@gmail.com"
    ) {
        if (formStatus) {
            formStatus.textContent =
                "Please configure your email address in Portfolio.js first.";
        }
        return;
    }

    const formData = new FormData(contactForm);

    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const subject = String(formData.get("subject") || "").trim();
    const message = String(formData.get("message") || "").trim();

    const emailSubject = encodeURIComponent(
        `Portfolio enquiry: ${subject}`
    );

    const emailBody = encodeURIComponent(
        `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`
    );

    const mailtoURL =
        `mailto:${CONFIG.contactEmail}` +
        `?subject=${emailSubject}&body=${emailBody}`;

    if (formStatus) {
        formStatus.textContent =
            "Opening your email application...";
    }

    window.location.href = mailtoURL;
});


/* =========================================
   18. ACTIVE NAVIGATION
========================================= */

if ("IntersectionObserver" in window) {
    const sections = $$("main section[id]");
    const navigationLinks = $$(".nav-link");

    const sectionObserver = new IntersectionObserver(
        entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;

                const id = entry.target.id;

                navigationLinks.forEach(link => {
                    link.classList.toggle(
                        "active",
                        link.getAttribute("href") === `#${id}`
                    );
                });
            });
        },
        { rootMargin: "-30% 0px -55% 0px" }
    );

    sections.forEach(section => {
        sectionObserver.observe(section);
    });
}


/* =========================================
   19. SCROLL REVEAL
========================================= */

const revealElements = $$(
    ".section-heading, .about-main, .info-card, " +
    ".skill-card, .timeline-item, .tools-card, " +
    ".github-profile, .stat-card, .contact-card, " +
    ".contact-info, .contact-form"
);

revealElements.forEach(element => {
    element.classList.add("reveal");
});

if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
        (entries, observer) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;

                entry.target.classList.add("show");
                observer.unobserve(entry.target);
            });
        },
        { threshold: 0.12 }
    );

    revealElements.forEach(element => {
        revealObserver.observe(element);
    });
} else {
    revealElements.forEach(element => {
        element.classList.add("show");
    });
}


/* =========================================
   20. BACK TO TOP
========================================= */

const backToTop = $("#backToTop");
const header = $("#header");

window.addEventListener("scroll", () => {
    if (backToTop) {
        backToTop.classList.toggle(
            "visible",
            window.scrollY > 450
        );
    }

    if (header) {
        header.classList.toggle(
            "scrolled",
            window.scrollY > 30
        );
    }
});

addListener(backToTop, "click", () => {
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});


/* =========================================
   21. CURRENT YEAR
========================================= */

setText("#currentYear", new Date().getFullYear());


/* =========================================
   22. INITIALIZATION
========================================= */

console.log("Rishu Kushwaha Portfolio loaded successfully.");
console.log("Total projects:", projects.length);
console.log("GitHub:", CONFIG.githubUsername);