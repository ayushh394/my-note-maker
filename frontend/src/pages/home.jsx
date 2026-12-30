import Tasks from "./tasks.jsx";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "../home.module.css";

const SERVER = import.meta.env.VITE_API_URL || "http://localhost:5001";

function Home() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("All");
  const [activeSection, setActiveSection] = useState("Notes");

  const [profile, setProfile] = useState(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const [tasks, setTasks] = useState(() =>
    JSON.parse(localStorage.getItem("mynotemaker_tasks") || "[]")
  );

  const [documents, setDocuments] = useState(() =>
    JSON.parse(localStorage.getItem("mynotemaker_documents") || "[]")
  );

  const [documentTitle, setDocumentTitle] = useState("");
  const [documentDescription, setDocumentDescription] = useState("");
  const [documentFile, setDocumentFile] = useState(null);
  const [documentLoading, setDocumentLoading] = useState(false);

  const API = `${SERVER}/api/notes`;

  // Authentication and initial data
  useEffect(() => {
    if (!token) {
      navigate("/", { replace: true });
      return;
    }

    fetchNotes();
  }, [token, navigate]);

  // Fetch logged-in user profile
  useEffect(() => {
    if (!token) return;

    const fetchUserProfile = async () => {
      try {
        const response = await fetch(`${SERVER}/api/auth/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Profile load nahi hua.");
        }

        setProfile(data.user);
      } catch (error) {
        console.error("Profile fetch error:", error);
      }
    };

    fetchUserProfile();
  }, [token]);

  // Save tasks
  useEffect(() => {
    localStorage.setItem("mynotemaker_tasks", JSON.stringify(tasks));
  }, [tasks]);

  // Save document details
  useEffect(() => {
    localStorage.setItem(
      "mynotemaker_documents",
      JSON.stringify(documents)
    );
  }, [documents]);

  // Fetch notes
  const fetchNotes = async () => {
    try {
      const response = await fetch(API, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Notes load nahi hue");
      }

      setNotes(data.notes || []);
    } catch (error) {
      setMessage("Notes load nahi hue. Backend check karo.");
    }
  };

  // Save note
  const saveNote = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      setMessage("Note ka title likho.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Note save nahi hua");
      }

      setTitle("");
      setContent("");
      setMessage("Note successfully save ho gaya!");
      await fetchNotes();
    } catch (error) {
      setMessage(error.message || "Backend se connection nahi ho raha.");
    } finally {
      setLoading(false);
    }
  };

  // Delete note
  const deleteNote = async (id) => {
    try {
      const response = await fetch(`${API}/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Note delete nahi hua");
      }

      setMessage("Note delete ho gaya.");
      await fetchNotes();
    } catch (error) {
      setMessage(error.message || "Note delete nahi hua.");
    }
  };

  // Open IndexedDB
  const openDocumentDB = () => {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("MyNoteMakerDB", 1);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains("documents")) {
          db.createObjectStore("documents", { keyPath: "id" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  };

  // Save PDF file in IndexedDB
  const savePDF = async (id, file) => {
    const db = await openDocumentDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction("documents", "readwrite");

      transaction.objectStore("documents").put({
        id,
        file,
      });

      transaction.oncomplete = () => {
        db.close();
        resolve();
      };

      transaction.onerror = () => {
        db.close();
        reject(transaction.error);
      };

      transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    });
  };

  // Get PDF from IndexedDB
  const getPDF = async (id) => {
    const db = await openDocumentDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction("documents", "readonly");
      const request = transaction.objectStore("documents").get(id);

      request.onsuccess = () => {
        db.close();
        resolve(request.result?.file || null);
      };

      request.onerror = () => {
        db.close();
        reject(request.error);
      };
    });
  };

  // Delete PDF from IndexedDB
  const removePDF = async (id) => {
    const db = await openDocumentDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction("documents", "readwrite");

      transaction.objectStore("documents").delete(id);

      transaction.oncomplete = () => {
        db.close();
        resolve();
      };

      transaction.onerror = () => {
        db.close();
        reject(transaction.error);
      };

      transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    });
  };

  // Upload document
  const addDocument = async (e) => {
    e.preventDefault();

    if (!documentTitle.trim()) {
      setMessage("Document title likho.");
      return;
    }

    if (!documentFile) {
      setMessage("PDF file select karo.");
      return;
    }

    const isPDF =
      documentFile.type === "application/pdf" ||
      documentFile.name.toLowerCase().endsWith(".pdf");

    if (!isPDF) {
      setMessage("Sirf PDF files upload kar sakte ho.");
      return;
    }

    setDocumentLoading(true);
    setMessage("");

    try {
      const id = Date.now();

      await savePDF(id, documentFile);

      const newDocument = {
        id,
        title: documentTitle.trim(),
        description: documentDescription.trim(),
        fileName: documentFile.name,
        fileSize: documentFile.size,
      };

      setDocuments((prev) => [...prev, newDocument]);

      setDocumentTitle("");
      setDocumentDescription("");
      setDocumentFile(null);

      const fileInput = document.getElementById("document-file-input");
      if (fileInput) fileInput.value = "";

      setMessage("PDF successfully uploaded!");
    } catch (error) {
      setMessage("PDF upload nahi hua. Browser storage check karo.");
    } finally {
      setDocumentLoading(false);
    }
  };

  // Download document
  const downloadDocument = async (doc) => {
    try {
      const file = await getPDF(doc.id);

      if (!file) {
        setMessage("PDF file nahi mili. Dobara upload karo.");
        return;
      }

      const url = URL.createObjectURL(file);
      const link = document.createElement("a");

      link.href = url;
      link.download = doc.fileName || `${doc.title}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setMessage("PDF download started!");
    } catch (error) {
      setMessage("PDF download nahi ho paya.");
    }
  };

  // Delete document
  const deleteDocument = async (id) => {
    try {
      await removePDF(id);

      setDocuments((prev) =>
        prev.filter((doc) => doc.id !== id)
      );

      setMessage("Document deleted successfully!");
    } catch (error) {
      setMessage("Document delete nahi hua.");
    }
  };

  // Filter notes
  const filteredNotes = notes.filter((note) => {
    const matchesSearch = `${note.title} ${note.content || ""}`
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesTab =
      activeTab === "All" ||
      (note.category || "Personal") === activeTab;

    return matchesSearch && matchesTab;
  });

  const menuItems = [
    { icon: "▦", label: "Overview" },
    { icon: "▢", label: "Tasks" },
    { icon: "▤", label: "Documents" },
    { icon: "▧", label: "Notes" },
    { icon: "⌁", label: "Output" },
    { icon: "ⓘ", label: "Support" },
  ];

  const sectionTitles = {
    Overview: "Your Overview",
    Tasks: "My Tasks",
    Documents: "My Documents",
    Notes: "My Notes",
    Output: "Saved Notes",
    Support: "Help & Support",
  };

  const pageHeading = sectionTitles[activeSection];

  const changeSection = (section) => {
    setActiveSection(section);
    setMessage("");
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/", { replace: true });
  };

  const profilePhotoURL = profile?.profilePhoto
    ? `${SERVER}${profile.profilePhoto}`
    : "";

  return (
    <div className={styles.dashboard}>
      {/* SIDEBAR */}
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.brandIcon}>✦</span>
          <span>MyNoteMaker</span>
        </div>

        <p className={styles.menuLabel}>WORKSPACE</p>

        <nav className={styles.navigation}>
          {menuItems.map((item) => (
            <button
              key={item.label}
              type="button"
              className={`${styles.navItem} ${
                activeSection === item.label ? styles.navActive : ""
              }`}
              onClick={() => changeSection(item.label)}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              {item.label}

              {activeSection === item.label && (
                <span className={styles.activeDot}>●</span>
              )}
            </button>
          ))}
        </nav>

        <div className={styles.sidebarBottom}>
          <div className={styles.sidebarTip}>
            <span>✧</span>
            <p>Your ideas deserve a beautiful space.</p>
          </div>

          <button
            type="button"
            className={styles.logoutButton}
            onClick={handleLogout}
          >
            ↪ &nbsp; Log out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.breadcrumb}>
            Workspace <span>/</span> <strong>{pageHeading}</strong>
          </div>

          <div className={styles.topActions}>
            <span className={styles.statusDot}></span>
            <span className={styles.onlineText}>Your workspace</span>

            {/* PROFILE AVATAR AND DROPDOWN */}
            <div
              style={{
                position: "relative",
                marginLeft: "12px",
              }}
            >
              <button
                type="button"
                aria-label="Open profile menu"
                aria-expanded={profileMenuOpen}
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "50%",
                  border: "2px solid #e5d9ff",
                  background: "#eee7ff",
                  color: "#7046c7",
                  fontSize: "18px",
                  fontWeight: "700",
                  cursor: "pointer",
                  overflow: "hidden",
                  padding: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {profilePhotoURL ? (
                  <img
                    src={profilePhotoURL}
                    alt="Profile"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  profile?.name?.charAt(0)?.toUpperCase() || "Y"
                )}
              </button>

              {profileMenuOpen && (
                <div
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "54px",
                    width: "235px",
                    background: "#fff",
                    borderRadius: "14px",
                    padding: "15px",
                    boxShadow: "0 10px 35px rgba(0,0,0,0.15)",
                    zIndex: 1000,
                    border: "1px solid #eee8f7",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      marginBottom: "12px",
                    }}
                  >
                    <div
                      style={{
                        width: "42px",
                        height: "42px",
                        borderRadius: "50%",
                        overflow: "hidden",
                        background: "#eee7ff",
                        color: "#7046c7",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: "700",
                        flexShrink: 0,
                      }}
                    >
                      {profilePhotoURL ? (
                        <img
                          src={profilePhotoURL}
                          alt="Profile"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      ) : (
                        profile?.name?.charAt(0)?.toUpperCase() || "Y"
                      )}
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <strong
                        style={{
                          display: "block",
                          fontSize: "14px",
                          color: "#27213a",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {profile?.name || "My Account"}
                      </strong>

                      <span
                        style={{
                          display: "block",
                          fontSize: "11px",
                          color: "#888",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {profile?.email || ""}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      borderTop: "1px solid #eee",
                      marginBottom: "9px",
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate("/profile");
                    }}
                    style={{
                      width: "100%",
                      padding: "11px",
                      border: "none",
                      background: "#f5f1ff",
                      color: "#7046c7",
                      borderRadius: "9px",
                      cursor: "pointer",
                      textAlign: "left",
                      fontWeight: "600",
                      marginBottom: "7px",
                    }}
                  >
                    👤 &nbsp; My Profile
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    style={{
                      width: "100%",
                      padding: "11px",
                      border: "none",
                      background: "#fff0f0",
                      color: "#c03939",
                      borderRadius: "9px",
                      cursor: "pointer",
                      textAlign: "left",
                      fontWeight: "600",
                    }}
                  >
                    ↪ &nbsp; Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className={styles.content}>
          {/* WELCOME */}
          <section className={styles.welcome}>
            <div>
              <p className={styles.eyebrow}>
                YOUR PERSONAL WORKSPACE
              </p>

              <h1>
                {activeSection === "Notes"
                  ? "Good ideas start here."
                  : pageHeading}
              </h1>

              <p className={styles.welcomeText}>
                Capture your thoughts, organize your ideas, and keep
                everything in one place.
              </p>
            </div>

            <div className={styles.welcomeDecoration}>
              <span>✦</span>
              <span>✧</span>
              <span>✦</span>
            </div>
          </section>

          {message && (
            <p className={styles.message} role="status">
              {message}
            </p>
          )}

          {/* OVERVIEW */}
          {activeSection === "Overview" && (
            <section className={styles.notesSection}>
              <h2>Workspace Summary</h2>

              <div className={styles.notesGrid}>
                {[
                  ["Total Notes", notes.length, "▧"],
                  ["Total Tasks", tasks.length, "▢"],
                  [
                    "Completed Tasks",
                    tasks.filter((t) => t.completed).length,
                    "✓",
                  ],
                  ["Documents", documents.length, "▤"],
                ].map(([label, value, icon]) => (
                  <article className={styles.noteCard} key={label}>
                    <span className={styles.noteBadge}>{icon}</span>
                    <h2>{value}</h2>
                    <p>{label}</p>
                  </article>
                ))}
              </div>

              <h2>Quick Actions</h2>

              <div className={styles.tabs}>
                <button
                  className={styles.tab}
                  onClick={() => changeSection("Notes")}
                >
                  Create Note
                </button>

                <button
                  className={styles.tab}
                  onClick={() => changeSection("Tasks")}
                >
                  Manage Tasks
                </button>

                <button
                  className={styles.tab}
                  onClick={() => changeSection("Documents")}
                >
                  Add Document
                </button>
              </div>
            </section>
          )}

          {/* TASKS */}
          {activeSection === "Tasks" && (
            <Tasks onTasksChange={setTasks} />
          )}

          {/* DOCUMENTS */}
          {activeSection === "Documents" && (
            <section className={styles.notesSection}>
              <div className={styles.createPanel}>
                <div className={styles.createHeading}>
                  <div className={styles.createIcon}>＋</div>

                  <div>
                    <h2>Upload a document</h2>
                    <p>
                      Store your important PDF files in one place.
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={addDocument}
                  className={styles.noteForm}
                >
                  <input
                    className={styles.input}
                    value={documentTitle}
                    onChange={(e) => setDocumentTitle(e.target.value)}
                    placeholder="Document title..."
                  />

                  <textarea
                    className={styles.textarea}
                    value={documentDescription}
                    onChange={(e) =>
                      setDocumentDescription(e.target.value)
                    }
                    placeholder="Document description..."
                  />

                  <label>
                    Select PDF File

                    <input
                      id="document-file-input"
                      className={styles.input}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={(e) =>
                        setDocumentFile(e.target.files?.[0] || null)
                      }
                    />
                  </label>

                  {documentFile && (
                    <p className={styles.formHint}>
                      Selected: {documentFile.name}
                    </p>
                  )}

                  <button
                    className={styles.primaryButton}
                    type="submit"
                    disabled={documentLoading}
                  >
                    {documentLoading
                      ? "Uploading..."
                      : "Upload PDF ↗"}
                  </button>
                </form>
              </div>

              <div className={styles.notesHeading}>
                <div>
                  <p className={styles.eyebrow}>YOUR COLLECTION</p>
                  <h2>My Documents ({documents.length})</h2>
                </div>
              </div>

              {documents.length === 0 ? (
                <div className={styles.empty}>
                  <h3>No documents uploaded</h3>
                  <p>Upload your first PDF to get started.</p>
                </div>
              ) : (
                <div className={styles.notesGrid}>
                  {documents.map((doc) => (
                    <article
                      className={styles.noteCard}
                      key={doc.id}
                    >
                      <div className={styles.cardTop}>
                        <span className={styles.noteBadge}>
                          PDF Document
                        </span>
                        <span>📄</span>
                      </div>

                      <h3 className={styles.noteTitle}>
                        {doc.title}
                      </h3>

                      <p className={styles.noteContent}>
                        {doc.description || "No description added."}
                      </p>

                      <p className={styles.formHint}>
                        {doc.fileName}
                      </p>

                      <div className={styles.cardFooter}>
                        <button
                          type="button"
                          className={styles.deleteLink}
                          onClick={() => downloadDocument(doc)}
                        >
                          Download ↓
                        </button>

                        <button
                          type="button"
                          className={styles.deleteLink}
                          onClick={() => deleteDocument(doc.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* NOTES */}
          {activeSection === "Notes" && (
            <>
              <section className={styles.createPanel}>
                <div className={styles.createHeading}>
                  <div className={styles.createIcon}>＋</div>

                  <div>
                    <h2>Create a new note</h2>
                    <p>Something on your mind? Write it down.</p>
                  </div>
                </div>

                <form onSubmit={saveNote} className={styles.noteForm}>
                  <input
                    className={styles.input}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Give your note a title..."
                  />

                  <textarea
                    className={styles.textarea}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Start writing your thoughts here..."
                    rows={3}
                  />

                  <div className={styles.formFooter}>
                    <span className={styles.formHint}>
                      ✧ &nbsp; Your ideas, all in one place
                    </span>

                    <button
                      type="submit"
                      disabled={loading}
                      className={styles.primaryButton}
                    >
                      {loading ? "Saving..." : "Save note ↗"}
                    </button>
                  </div>
                </form>
              </section>

              <section className={styles.notesSection}>
                <div className={styles.notesHeading}>
                  <div>
                    <p className={styles.eyebrow}>YOUR COLLECTION</p>
                    <h2>
                      My Notes <span>{notes.length}</span>
                    </h2>
                  </div>
                </div>

                <div className={styles.toolbar}>
                  <div className={styles.tabs}>
                    {["All", "Projects", "Business", "Personal"].map(
                      (tab) => (
                        <button
                          type="button"
                          key={tab}
                          onClick={() => setActiveTab(tab)}
                          className={`${styles.tab} ${
                            activeTab === tab ? styles.tabActive : ""
                          }`}
                        >
                          {tab}

                          {tab === "All" && (
                            <span className={styles.tabCount}>
                              {notes.length}
                            </span>
                          )}
                        </button>
                      )
                    )}
                  </div>

                  <label className={styles.searchBox}>
                    <span>⌕</span>

                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search notes..."
                    />
                  </label>
                </div>

                {filteredNotes.length === 0 ? (
                  <div className={styles.empty}>
                    <h3>
                      {search
                        ? "No matching notes"
                        : "Your space is waiting"}
                    </h3>

                    <p>
                      {search
                        ? "Try another search term."
                        : "Create your first note above."}
                    </p>
                  </div>
                ) : (
                  <div className={styles.notesGrid}>
                    {filteredNotes.map((note, index) => (
                      <article
                        key={note._id}
                        className={`${styles.noteCard} ${
                          styles[`noteTone${index % 4}`]
                        }`}
                      >
                        <div className={styles.cardTop}>
                          <span className={styles.noteBadge}>
                            {note.category || "Personal"}
                          </span>

                          <button
                            type="button"
                            className={styles.cardMenu}
                            onClick={() => deleteNote(note._id)}
                          >
                            ×
                          </button>
                        </div>

                        <h3 className={styles.noteTitle}>
                          {note.title}
                        </h3>

                        <p className={styles.noteContent}>
                          {note.content || "No additional details."}
                        </p>

                        <div className={styles.cardFooter}>
                          <span>✦ Saved note</span>

                          <button
                            className={styles.deleteLink}
                            onClick={() => deleteNote(note._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {/* OUTPUT */}
          {activeSection === "Output" && (
            <section className={styles.notesSection}>
              <h2>Saved Notes ({notes.length})</h2>
              <p>All your saved notes in one place.</p>

              {notes.length === 0 ? (
                <div className={styles.empty}>
                  <h3>No saved notes</h3>

                  <button
                    className={styles.primaryButton}
                    onClick={() => changeSection("Notes")}
                  >
                    Create a Note
                  </button>
                </div>
              ) : (
                <div className={styles.notesGrid}>
                  {notes.map((note) => (
                    <article
                      className={styles.noteCard}
                      key={note._id}
                    >
                      <span className={styles.noteBadge}>
                        {note.category || "Personal"}
                      </span>

                      <h3>{note.title}</h3>
                      <p>{note.content}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* SUPPORT */}
          {activeSection === "Support" && (
            <section className={styles.notesSection}>
              <h2>Help & Support</h2>
              <p>
                Some helpful information about using MyNoteMaker.
              </p>

              {[
                [
                  "How do I create a note?",
                  "Open Notes, enter a title and content, then click Save Note.",
                ],
                [
                  "How do I delete a note?",
                  "Use the Delete option on the note card.",
                ],
                [
                  "How do I manage tasks?",
                  "Open Tasks, add a task, and tick its checkbox when completed.",
                ],
                [
                  "Where are my tasks and documents saved?",
                  "Tasks and document details are stored locally in this browser. PDF files are stored in browser storage on this device.",
                ],
                [
                  "How do I log out?",
                  "Click Log out at the bottom of the sidebar.",
                ],
              ].map(([question, answer]) => (
                <article className={styles.noteCard} key={question}>
                  <h3>{question}</h3>
                  <p>{answer}</p>
                </article>
              ))}
            </section>
          )}

          <p className={styles.footerText}>
            Made for your thoughts, built for your day. ✦
          </p>
        </div>
      </main>
    </div>
  );
}

export default Home;