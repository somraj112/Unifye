import { useEffect, useState } from 'react';
import { Newspaper } from 'lucide-react';
import toast from 'react-hot-toast';
import CreatePost from '../components/feed/CreatePost';
import PostCard from '../components/feed/PostCard';
import Button from '../components/ui/Button';
import Loader from '../components/ui/Loader';
import EmptyState from '../components/ui/EmptyState';
import { useAuth } from '../context/AuthContext';
import feedService from '../services/feed.service';

const postId = post => post._id || post.id;

function appendPosts(existing, incoming) {
  const byId = new Map(existing.map(post => [postId(post), post]));
  for (const post of incoming) {
    // Keep the latest local edits if a record also appears on the next page.
    if (!byId.has(postId(post))) byId.set(postId(post), post);
  }
  return [...byId.values()];
}

const Feed = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [request, setRequest] = useState({ cursor: '' });
  const [nextCursor, setNextCursor] = useState(null);
  const [status, setStatus] = useState('loading');
  const [creatingPost, setCreatingPost] = useState(false);

  const loadPage = cursor => {
    setStatus('loading');
    setRequest({ cursor });
  };

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function fetchPosts() {
      try {
        const data = await feedService.getPosts({ cursor: request.cursor, signal });
        if (signal.aborted) return;
        const page = Array.isArray(data) ? data : data.posts;
        if (!Array.isArray(page)) throw new Error("Unexpected feed response");
        setPosts(current => appendPosts(current, page));
        setNextCursor(data.nextCursor ?? null);
        setStatus('ready');
      } catch {
        if (!signal.aborted) setStatus('failed');
      }
    }

    fetchPosts();
    return () => controller.abort();
  }, [request]);

  const handleCreatePost = async postData => {
    setCreatingPost(true);
    try {
      const { post } = await feedService.createPost(postData);
      if (post) {
        const created = { ...post, authorId: user };
        setPosts(current => appendPosts([created], current));
      } else {
        // A successful response without the saved record needs a refresh.
        loadPage('');
      }
      return true;
    } catch (error) {
      toast.error(error.response?.data?.msg || "Couldn't publish. Your draft is still here.");
      return false;
    } finally {
      setCreatingPost(false);
    }
  };

  const handleDelete = id => setPosts(current => current.filter(post => postId(post) !== id));
  const handleEdit = updated => setPosts(current => current.map(post =>
    postId(post) === postId(updated) ? { ...post, ...updated } : post
  ));

  return (
    <div className="max-w-2xl mx-auto py-5 md:py-8">
      <CreatePost onPost={handleCreatePost} isPosting={creatingPost} />

      <div className="space-y-6">
        {posts.map(post => (
          <PostCard key={postId(post)} post={post} onDelete={handleDelete} onEdit={handleEdit} />
        ))}
      </div>

      {status === 'loading' ? (
        <Loader className="py-6" />
      ) : status === 'failed' ? (
        <div className="py-4 text-center">
          <p role="alert" className="mb-3 text-sm text-gray-600">Couldn’t load posts.</p>
          <Button variant="secondary" onClick={() => loadPage(request.cursor)}>Try again</Button>
        </div>
      ) : nextCursor ? (
        <Button variant="secondary" className="w-full" onClick={() => loadPage(nextCursor)}>
          Load more
        </Button>
      ) : posts.length === 0 && (
        <EmptyState
          icon={Newspaper}
          title="No posts yet"
          description="Be the first to share something with your campus!"
        />
      )}
    </div>
  );
};

export default Feed;
