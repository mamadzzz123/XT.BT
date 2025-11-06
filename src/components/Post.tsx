import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader } from "./ui/card";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Heart, MessageCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ar } from "date-fns/locale";
import { useNavigate } from "react-router-dom";

interface PostProps {
  post: {
    id: string;
    content: string;
    image_url: string | null;
    created_at: string;
    user_id: string;
    profiles: {
      username: string;
      display_name: string | null;
      avatar_url: string | null;
    };
  };
  onDelete?: () => void;
}

const Post = ({ post, onDelete }: PostProps) => {
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [commentsCount, setCommentsCount] = useState(0);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadPostData();
  }, [post.id]);

  const loadPostData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setCurrentUserId(user.id);

      const { data: likeData } = await supabase
        .from("likes")
        .select()
        .eq("post_id", post.id)
        .eq("user_id", user.id)
        .single();

      setLiked(!!likeData);
    }

    const { count: likesCount } = await supabase
      .from("likes")
      .select("*", { count: "exact", head: true })
      .eq("post_id", post.id);

    const { count: commentsCount } = await supabase
      .from("comments")
      .select("*", { count: "exact", head: true })
      .eq("post_id", post.id);

    setLikesCount(likesCount || 0);
    setCommentsCount(commentsCount || 0);
  };

  const handleLike = async () => {
    if (!currentUserId) return;

    try {
      if (liked) {
        await supabase
          .from("likes")
          .delete()
          .eq("post_id", post.id)
          .eq("user_id", currentUserId);
        setLikesCount((prev) => prev - 1);
      } else {
        await supabase.from("likes").insert({
          post_id: post.id,
          user_id: currentUserId,
        });
        setLikesCount((prev) => prev + 1);
      }
      setLiked(!liked);
    } catch (error) {
      toast.error("خطا در لایک کردن");
    }
  };

  const handleDelete = async () => {
    if (!currentUserId || currentUserId !== post.user_id) return;

    try {
      const { error } = await supabase.from("posts").delete().eq("id", post.id);
      if (error) throw error;

      toast.success("پست حذف شد");
      onDelete?.();
    } catch (error) {
      toast.error("خطا در حذف پست");
    }
  };

  const timeAgo = formatDistanceToNow(new Date(post.created_at), {
    addSuffix: true,
    locale: ar,
  });

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div 
            className="flex items-center gap-3 cursor-pointer" 
            onClick={() => navigate(`/profile/${post.profiles.username}`)}
          >
            <Avatar>
              {post.profiles.avatar_url && <AvatarImage src={post.profiles.avatar_url} />}
              <AvatarFallback className="bg-primary text-primary-foreground">
                {post.profiles.display_name?.[0] || post.profiles.username[0]}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold">{post.profiles.display_name || post.profiles.username}</p>
              <p className="text-sm text-muted-foreground">@{post.profiles.username} · {timeAgo}</p>
            </div>
          </div>
          {currentUserId === post.user_id && (
            <Button variant="ghost" size="icon" onClick={handleDelete}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {post.content && (
          <p className="text-foreground whitespace-pre-wrap">{post.content}</p>
        )}
        
        {post.image_url && (
          <img
            src={post.image_url}
            alt="Post image"
            className="rounded-lg w-full object-cover max-h-96"
          />
        )}
        
        <div className="flex items-center gap-4 pt-2 border-t">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLike}
            className={liked ? "text-red-500" : ""}
          >
            <Heart className={`ml-2 h-4 w-4 ${liked ? "fill-current" : ""}`} />
            {likesCount}
          </Button>
          <Button variant="ghost" size="sm">
            <MessageCircle className="ml-2 h-4 w-4" />
            {commentsCount}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default Post;
