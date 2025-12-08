// components/CreatePostForm.tsx
import React, { useState, CSSProperties } from 'react';
import { auth, db } from '../firebase';
import { addDoc, collection, doc, getDoc, serverTimestamp } from 'firebase/firestore';

// Define styles for the component
const styles: Record<string, CSSProperties> = {
  createPostCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: '8px',
    padding: '25px 30px',
    marginBottom: '20px',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    width: '47.5vw',
  },
  topRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px',
  },
  cardTitle: {
    fontSize: '20px',
    fontWeight: 500,
    marginBottom: '10px',
    color: '#FFF',
  },
  addVideoButton: {
    padding: '8px 14px',
    backgroundColor: '#2A2A2A',
    color: '#ccff59',
    borderRadius: '20px',
    border: '1px solid #444',
    fontSize: '13px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  addVideoButtonHover: {
    backgroundColor: '#383838',
    transform: 'translateY(-1px)',
  },

  videoHeader: {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  marginTop: '10px',
  marginBottom: '20px',
},

videoIcon: {
  width: '55px',
  height: '55px',
  borderRadius: '12px',
  backgroundColor: '#ff0000',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  boxShadow: '0 4px 12px rgba(255,0,0,0.4)',
  marginBottom: '8px',
},

videoPlayTriangle: {
  width: 0,
  height: 0,
  borderTop: '10px solid transparent',
  borderBottom: '10px solid transparent',
  borderLeft: '16px solid white',
  marginLeft: '4px',
},

videoHeaderText: {
  fontSize: '17px',
  fontWeight: 600,
  color: '#ccff59',
},


  formGroup: {
    marginBottom: '10px',
  },
  inputField: {
    width: '96%',
    padding: '12px 15px',
    backgroundColor: '#2A2A2A',
    border: '1px solid #444',
    borderRadius: '4px',
    color: 'white',
    fontSize: '15px',
    transition: 'all 0.2s ease',
  },
  inputFieldFocused: {
    outline: 'none',
    borderColor: '#00ff99',
    boxShadow: '0 0 0 2px rgba(0, 255, 153, 0.3)',
  },
  textareaField: {
    minHeight: '80px',
    resize: 'vertical',
  },
  submitButton: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#ccff59',
    color: 'black',
    border: 'none',
    borderRadius: '30px',
    fontSize: '15px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  submitButtonHover: {
    backgroundColor: '#b8e550',
    transform: 'translateY(-1px)',
  },
  submitButtonDisabled: {
    backgroundColor: '#555',
    color: '#999',
    cursor: 'not-allowed',
  },
  errorMessage: {
    marginTop: '15px',
    padding: '10px',
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    border: '1px solid rgba(255, 68, 68, 0.3)',
    borderRadius: '4px',
    color: '#ff6666',
    textAlign: 'center',
    fontSize: '14px',
  },
  successMessage: {
    marginTop: '15px',
    padding: '10px',
    backgroundColor: 'rgba(0, 255, 153, 0.1)',
    border: '1px solid rgba(0, 255, 153, 0.3)',
    borderRadius: '4px',
    color: '#00ff99',
    textAlign: 'center',
    fontSize: '14px',
  },

  // Modal styles
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: '#1E1E1E',
    borderRadius: '8px',
    padding: '20px 24px',
    maxWidth: '480px',
    width: '90%',
    boxShadow: '0 10px 25px rgba(0,0,0,0.4)',
  },
  modalTitle: {
    fontSize: '18px',
    fontWeight: 500,
    marginBottom: '10px',
    color: '#FFF',
  },
  modalText: {
    fontSize: '14px',
    color: '#DDD',
    marginBottom: '12px',
    lineHeight: 1.5,
  },
  modalInput: {
    width: '100%',
    padding: '10px 12px',
    backgroundColor: '#2A2A2A',
    border: '1px solid #444',
    borderRadius: '4px',
    color: '#FFF',
    fontSize: '14px',
    marginTop: '6px',
  },
  modalButtonsRow: {
    marginTop: '16px',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '8px',
  },
  modalPrimaryButton: {
    padding: '8px 14px',
    borderRadius: '20px',
    border: 'none',
    backgroundColor: '#ccff59',
    color: '#000',
    fontSize: '14px',
    fontWeight: 500,
    cursor: 'pointer',
  },
  modalSecondaryButton: {
    padding: '8px 14px',
    borderRadius: '20px',
    border: '1px solid #444',
    backgroundColor: '#2A2A2A',
    color: '#FFF',
    fontSize: '14px',
    cursor: 'pointer',
  },
  modalError: {
    marginTop: '8px',
    fontSize: '13px',
    color: '#ff6666',
  },
  modalSuccess: {
    marginTop: '8px',
    fontSize: '13px',
    color: '#00ff99',
  },
};

const VIDEO_PREFIX =
  'https://streamly-sunami.vercel.app/watch?v=processed-';

// Cloud Run proxy URL
const PROXY_BASE_URL =
  'https://proxy-server-73730881205.us-west2.run.app';

const CreatePostForm: React.FC = () => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  // video-related state
  const [videoUrl, setVideoUrl] = useState(''); // original watch URL (if verified)
  const [videoInput, setVideoInput] = useState(''); // what's in the modal input
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [videoError, setVideoError] = useState('');
  const [videoVerified, setVideoVerified] = useState(false);
  const [videoChecking, setVideoChecking] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [hoveredElements, setHoveredElements] = useState<
    Record<string, boolean>
  >({});

  // Helper function to handle hover state
  const handleHover = (element: string, isHovered: boolean) => {
    setHoveredElements(prev => ({
      ...prev,
      [element]: isHovered,
    }));
  };

  const invalidVideoMessage =
    'Video URL is not valid. Please check the link and try again.';

  const handleVerifyVideo = async () => {
    setVideoError('');
    setVideoVerified(false);

    const trimmed = videoInput.trim();
    if (!trimmed) {
      setVideoError('Please paste your video link.');
      return;
    }

    // 1️⃣ Check that URL starts with the Streamly watch prefix
    if (!trimmed.startsWith(VIDEO_PREFIX)) {
      setVideoError(`Link must start with: ${VIDEO_PREFIX}`);
      return;
    }

    // 2️⃣ Parse the URL and extract the v= parameter
    let vParam: string | null = null;
    try {
      const urlObj = new URL(trimmed);
      vParam = urlObj.searchParams.get('v'); // e.g. "processed-...mp4"

      if (!vParam || !vParam.startsWith('processed-')) {
        setVideoError(invalidVideoMessage);
        return;
      }

      // Basic filename sanity check on the part after "processed-"
      const idPart = vParam.replace('processed-', '');
      if (!/^[A-Za-z0-9_-]+\.mp4$/.test(idPart)) {
        setVideoError(invalidVideoMessage);
        return;
      }
    } catch {
      setVideoError(invalidVideoMessage);
      return;
    }

    setVideoChecking(true);
    try {
      // Call your Cloud Run proxy to check GCS
      const resp = await fetch(
        `${PROXY_BASE_URL}/verify-video?id=${encodeURIComponent(vParam!)}`
      );

      if (!resp.ok) {
        setVideoError(invalidVideoMessage);
        return;
      }

      const data: { valid: boolean } = await resp.json();

      if (!data.valid) {
        setVideoError(invalidVideoMessage);
        return;
      }

      const storageUrl =
      "https://storage.googleapis.com/sunami-yt-processed-videos/" + vParam;

    // Save bucket URL to Firestore
    setVideoUrl(storageUrl);

    setVideoVerified(true);

    // Auto-close modal
    setShowVideoModal(false);
    } catch (err) {
      console.error('Error verifying video URL:', err);
      setVideoError(invalidVideoMessage);
    } finally {
      setVideoChecking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!auth.currentUser) {
      setError('You must be signed in to create a post');
      return;
    }

    if (!title.trim() || !content.trim()) {
      setError('Please provide both title and content');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      // Get user data
      const userRef = doc(db, 'users', auth.currentUser.uid);
      const userSnap = await getDoc(userRef);
      const userData = userSnap.data();

      // Create post document
      await addDoc(collection(db, 'posts'), {
        title,
        content,
        videoUrl: videoUrl || null, // attach verified watch URL if present
        authorId: auth.currentUser.uid,
        authorUsername: userData?.displayUsername || 'Anonymous',
        authorProfilePic: userData?.profilePic || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        upvotes: 0,
        downvotes: 0,
        commentCount: 0,
      });

      // Reset form
      setTitle('');
      setContent('');
      setVideoUrl('');
      setVideoInput('');
      setVideoVerified(false);

      setSuccess('Post created successfully!');

      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch (err: any) {
      console.error('Error creating post:', err);
      setError(err.message || 'Error creating post');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Add keyframes animation to document
  React.useEffect(() => {
    if (typeof document !== 'undefined') {
      const style = document.createElement('style');
      style.innerHTML = `
        @keyframes fadeOut {
          0% { opacity: 1; }
          90% { opacity: 1; }
          100% { opacity: 0; }
        }
      `;
      document.head.appendChild(style);

      return () => {
        document.head.removeChild(style);
      };
    }
  }, []);

  return (
    <div style={styles.createPostCard}>
      <div style={styles.topRow}>
        <h2 style={styles.cardTitle}>Create a Post</h2>
        <button
          type="button"
          onClick={() => {
            setShowVideoModal(true);
            setVideoError('');
            setVideoVerified(!!videoUrl);
            setVideoInput(videoUrl || '');
          }}
          style={{
            ...styles.addVideoButton,
            ...(hoveredElements.addVideoButton
              ? styles.addVideoButtonHover
              : {}),
          }}
          onMouseEnter={() => handleHover('addVideoButton', true)}
          onMouseLeave={() => handleHover('addVideoButton', false)}
        >
          + Add Video
        </button>
      </div>

      {videoUrl && (
        <div style={styles.videoHeader}>
          <div style={styles.videoIcon}>
            <div style={styles.videoPlayTriangle} />
          </div>
          <div style={styles.videoHeaderText}>Your Video Attached</div>
        </div>
      )}


      <form onSubmit={handleSubmit}>
        <div style={styles.formGroup}>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Post Title"
            required
            style={{
              ...styles.inputField,
              ...(focusedField === 'title'
                ? styles.inputFieldFocused
                : {}),
            }}
            onFocus={() => setFocusedField('title')}
            onBlur={() => setFocusedField(null)}
          />
        </div>

        <div style={styles.formGroup}>
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="What's on your mind?"
            required
            rows={5}
            style={{
              ...styles.inputField,
              ...styles.textareaField,
              ...(focusedField === 'content'
                ? styles.inputFieldFocused
                : {}),
            }}
            onFocus={() => setFocusedField('content')}
            onBlur={() => setFocusedField(null)}
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            ...styles.submitButton,
            ...(isSubmitting
              ? styles.submitButtonDisabled
              : {}),
            ...(hoveredElements.submitButton && !isSubmitting
              ? styles.submitButtonHover
              : {}),
          }}
          onMouseEnter={() => handleHover('submitButton', true)}
          onMouseLeave={() => handleHover('submitButton', false)}
        >
          {isSubmitting ? 'Posting...' : 'Post'}
        </button>

        {error && <div style={styles.errorMessage}>{error}</div>}

        {success && (
          <div
            style={{
              ...styles.successMessage,
              animation: 'fadeOut 3s forwards',
            }}
          >
            {success}
          </div>
        )}
      </form>

      {/* Video Modal */}
      {showVideoModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <h3 style={styles.modalTitle}>Attach a Video</h3>
            <p style={styles.modalText}>
              1. Go to your processed video page on Streamly.
              <br />
              2. Copy the full watch link for your video.
              <br />
              3. The link <strong>must</strong> start with:
              <br />
              <span
                style={{ color: '#ccff59', fontSize: '13px' }}
              >
                {VIDEO_PREFIX}
              </span>
            </p>

            <label
              style={{
                ...styles.modalText,
                marginBottom: 0,
              }}
            >
              Paste your video link below:
            </label>
            <input
              type="text"
              value={videoInput}
              onChange={e => {
                setVideoInput(e.target.value);
                setVideoError('');
                setVideoVerified(false);
              }}
              placeholder={
                VIDEO_PREFIX + 'your-video-id.mp4'
              }
              style={styles.modalInput}
            />

            {videoError && (
              <div style={styles.modalError}>
                {videoError}
              </div>
            )}
            {videoVerified && !videoError && (
              <div style={styles.modalSuccess}>
                ✅ Video link verified and attached.
              </div>
            )}

            <div style={styles.modalButtonsRow}>
              <button
                type="button"
                style={styles.modalSecondaryButton}
                onClick={() => setShowVideoModal(false)}
              >
                Close
              </button>
              <button
                type="button"
                style={styles.modalPrimaryButton}
                onClick={handleVerifyVideo}
                disabled={videoChecking}
              >
                {videoChecking
                  ? 'Verifying...'
                  : 'Verify Link'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreatePostForm;
