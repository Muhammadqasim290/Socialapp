// LinkVerse - Fully Fixed app.js
// LocalStorage Keys
const USERS_KEY = "lv_users";
const CURRENT_USER_KEY = "lv_currentUser";
const POSTS_KEY = "lv_posts";

// Helper Functions
function readJSON(key, fallback = []) {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    try {
        const parsed = JSON.parse(raw);
        return parsed ?? fallback;
    } catch {
        return fallback;
    }
}

function writeJSON(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// Load Users
function getUsers() {
    return readJSON(USERS_KEY, []);
}

// Save New User
function saveUser(user) {
    const users = getUsers();
    users.push(user);
    writeJSON(USERS_KEY, users);
}

// On Page Load
document.addEventListener("DOMContentLoaded", () => {

    const signupForm = document.getElementById("signupForm");
    const loginForm = document.getElementById("loginForm");

    // -------------------------------
    // SIGNUP PAGE
    // -------------------------------
    if (signupForm) {
        signupForm.addEventListener("submit", function (e) {
            e.preventDefault();

            const name = document.getElementById("signupName").value.trim();
            const email = document.getElementById("signupEmail").value.trim().toLowerCase();
            const password = document.getElementById("signupPassword").value;

            if (!name || !email || password.length < 3) {
                return alert("Enter valid Name, Email & Password (min 3 characters).");
            }

            const users = getUsers();
            if (users.some((u) => u.email === email)) {
                return alert("Email already registered. Please login.");
            }

            const newUser = {
                id: Date.now(),
                name,
                email,
                password,
            };

            saveUser(newUser);
            alert("Account created successfully! Redirecting to login...");
            location.href = "login.html";
        });
    }

    // -------------------------------
    // LOGIN PAGE
    // -------------------------------
    if (loginForm) {
        loginForm.addEventListener("submit", function (e) {
            e.preventDefault();

            const email = document.getElementById("loginEmail").value.trim().toLowerCase();
            const password = document.getElementById("loginPassword").value;

            const users = getUsers();
            const found = users.find((u) => u.email === email && u.password === password);

            if (!found) return alert("Invalid Login Credentials.");

            writeJSON(CURRENT_USER_KEY, found);
            location.href = "index.html";
        });
    }

    // -------------------------------
    // HOME PAGE (index.html)
    // -------------------------------
    const currentUser = readJSON(CURRENT_USER_KEY, null);

    if (document.getElementById("feed")) {
        if (!currentUser) {
            location.href = "signup.html";
            return;
        }

        document.getElementById("welcomeName").textContent = currentUser.name;

        const createPostForm = document.getElementById("createPostForm");
        const postText = document.getElementById("postText");
        const postImage = document.getElementById("postImage");
        const searchInput = document.getElementById("searchInput");
        const sortSelect = document.getElementById("sortSelect");
        const logoutBtn = document.getElementById("logoutBtn");
        const clearAllBtn = document.getElementById("clearAllBtn");
        const feed = document.getElementById("feed");
        const emptyState = document.getElementById("emptyState");

        let posts = readJSON(POSTS_KEY, []);
        if (!Array.isArray(posts)) posts = [];

        function savePosts() {
            writeJSON(POSTS_KEY, posts);
        }

        // -------------------------------
        // RENDER FEED
        // -------------------------------
        function renderFeed(search = "", sortMode = "latest") {
            feed.innerHTML = "";

            let filtered = [...posts];

            // Search Filter
            if (search) {
                const q = search.toLowerCase();
                filtered = filtered.filter(
                    (p) =>
                        p.text.toLowerCase().includes(q) ||
                        p.authorName.toLowerCase().includes(q)
                );
            }

            // Sorting
            if (sortMode === "latest") filtered.sort((a, b) => b.createdAt - a.createdAt);
            if (sortMode === "oldest") filtered.sort((a, b) => a.createdAt - b.createdAt);
            if (sortMode === "mostliked") filtered.sort((a, b) => b.likes - a.likes);

            if (filtered.length === 0) {
                emptyState.style.display = "block";
                return;
            } else {
                emptyState.style.display = "none";
            }

            filtered.forEach((post) => {
                const liked = post.likedBy?.includes(currentUser.email);
                const likeText = liked ? "💖 Liked" : "🤍 Like";

                const el = document.createElement("article");
                el.className = "post card";
                el.dataset.id = post.id;

                el.innerHTML = `
                    <div class="meta">
                        <div>
                            <div class="author">${post.authorName}</div>
                            <div class="time small muted">${new Date(
                                post.createdAt
                            ).toLocaleString()}</div>
                        </div>
                        <div class="small muted">${post.likes} ❤️</div>
                    </div>

                    <div class="content">${post.text}</div>
                    ${post.image ? `<img src="${post.image}">` : ""}

                    <div class="controls">
                        <button class="icon-btn like-btn">${likeText} <span class="count">${post.likes}</span></button>
                        <button class="icon-btn edit-btn">✏️ Edit</button>
                        <button class="icon-btn del-btn">🗑️ Delete</button>
                    </div>
                `;

                // Events
                el.querySelector(".like-btn").addEventListener("click", () => toggleLike(post.id));
                el.querySelector(".edit-btn").addEventListener("click", () => openEdit(post.id));
                el.querySelector(".del-btn").addEventListener("click", () => deletePost(post.id));

                feed.appendChild(el);
            });
        }

        // -------------------------------
        // CREATE NEW POST
        // -------------------------------
        createPostForm.addEventListener("submit", function (e) {
            e.preventDefault();

            if (!postText.value.trim() && !postImage.value.trim()) {
                return alert("Write something or add an image.");
            }

            const newPost = {
                id: Date.now(),
                text: postText.value.trim(),
                image: postImage.value.trim(),
                author: currentUser.email,
                authorName: currentUser.name,
                createdAt: Date.now(),
                likes: 0,
                likedBy: [],
            };

            posts.unshift(newPost);
            savePosts();
            renderFeed();
            postText.value = "";
            postImage.value = "";
        });

        // -------------------------------
        // LIKE BUTTON WORKING FIX
        // -------------------------------
        function toggleLike(id) {
            const post = posts.find((p) => p.id === id);
            if (!post) return;

            post.likedBy ||= [];
            const already = post.likedBy.includes(currentUser.email);

            if (already) {
                post.likedBy = post.likedBy.filter((u) => u !== currentUser.email);
            } else {
                post.likedBy.push(currentUser.email);
            }

            post.likes = post.likedBy.length;
            savePosts();
            renderFeed(searchInput.value, sortSelect.value);
        }

        // -------------------------------
        // DELETE POST
        // -------------------------------
        function deletePost(id) {
            if (!confirm("Delete this post?")) return;
            posts = posts.filter((p) => p.id !== id);
            savePosts();
            renderFeed();
        }

        // -------------------------------
        // EDIT POST
        // -------------------------------
        const editModal = document.getElementById("editModal");
        const editText = document.getElementById("editText");
        const editImage = document.getElementById("editImage");
        const saveEdit = document.getElementById("saveEdit");
        const cancelEdit = document.getElementById("cancelEdit");

        let editing = null;

        function openEdit(id) {
            const p = posts.find((x) => x.id === id);
            editing = p;
            editText.value = p.text;
            editImage.value = p.image;
            editModal.classList.remove("hidden");
        }

        cancelEdit.addEventListener("click", () => {
            editModal.classList.add("hidden");
            editing = null;
        });

        saveEdit.addEventListener("click", () => {
            if (!editing) return;
            editing.text = editText.value.trim();
            editing.image = editImage.value.trim();
            savePosts();
            renderFeed();
            editModal.classList.add("hidden");
        });

        // -------------------------------
        // SEARCH & SORT
        // -------------------------------
        searchInput.addEventListener("input", () =>
            renderFeed(searchInput.value, sortSelect.value)
        );
        sortSelect.addEventListener("change", () =>
            renderFeed(searchInput.value, sortSelect.value)
        );

        // -------------------------------
        // LOGOUT
        // -------------------------------
        logoutBtn.addEventListener("click", () => {
            localStorage.removeItem(CURRENT_USER_KEY);
            location.href = "login.html";
        });

        // -------------------------------
        // CLEAR ALL POSTS
        // -------------------------------
        clearAllBtn.addEventListener("click", () => {
            if (!confirm("Clear ALL posts?")) return;
            posts = [];
            savePosts();
            renderFeed();
        });

        // Initial Feed Load
        renderFeed();
    }
});
