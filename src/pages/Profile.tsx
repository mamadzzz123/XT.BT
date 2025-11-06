import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import Post from "@/components/Post";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

const Profile = () => {
  const { username } = useParams();
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);

  useEffect(() => {
    loadProfile();
  }, [username]);

  const loadProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUserId(user?.id || null);

      let targetUsername = username;
      if (!username && user) {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("username")
          .eq("id", user.id)
          .single();
        targetUsername = profileData?.username;
      }

      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", targetUsername)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);
      setIsOwnProfile(user?.id === profileData.id);

      const { data: postsData } = await supabase
        .from("posts")
        .select(`
          *,
          profiles (
            username,
            display_name,
            avatar_url
          )
        `)
        .eq("user_id", profileData.id)
        .order("created_at", { ascending: false });

      setPosts(postsData || []);

      const { count: followersCount } = await supabase
        .from("follows")
        .select("*", { count: "exact", head: true })
        .eq("following_id", profileData.id);

      const { count: followingCount } = await supabase
        .from("follows")
        .select("*", { count: "exact", head: true })
        .eq("follower_id", profileData.id);

      setFollowersCount(followersCount || 0);
      setFollowingCount(followingCount || 0);

      if (user && user.id !== profileData.id) {
        const { data: followData } = await supabase
          .from("follows")
          .select()
          .eq("follower_id", user.id)
          .eq("following_id", profileData.id)
          .single();

        setIsFollowing(!!followData);
      }
    } catch (error) {
      console.error("Error loading profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async () => {
    if (!currentUserId || !profile) return;

    try {
      if (isFollowing) {
        await supabase
          .from("follows")
          .delete()
          .eq("follower_id", currentUserId)
          .eq("following_id", profile.id);
        setFollowersCount((prev) => prev - 1);
        toast.success("آنفالو شد");
      } else {
        await supabase.from("follows").insert({
          follower_id: currentUserId,
          following_id: profile.id,
        });
        setFollowersCount((prev) => prev + 1);
        toast.success("فالو شد");
      }
      setIsFollowing(!isFollowing);
    } catch (error) {
      toast.error("خطا در فالو کردن");
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="space-y-6">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-xl text-muted-foreground">کاربر پیدا نشد</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <Card>
          <CardHeader className="text-center space-y-4">
            <Avatar className="w-24 h-24 mx-auto">
              {profile.avatar_url && <AvatarImage src={profile.avatar_url} />}
              <AvatarFallback className="bg-primary text-primary-foreground text-3xl">
                {profile.display_name?.[0] || profile.username[0]}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold">{profile.display_name || profile.username}</h1>
              <p className="text-muted-foreground">@{profile.username}</p>
            </div>
            {profile.bio && <p className="text-foreground">{profile.bio}</p>}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-center gap-8">
              <div className="text-center">
                <p className="text-2xl font-bold">{posts.length}</p>
                <p className="text-sm text-muted-foreground">پست</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">{followersCount}</p>
                <p className="text-sm text-muted-foreground">دنبال‌کننده</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">{followingCount}</p>
                <p className="text-sm text-muted-foreground">دنبال‌شونده</p>
              </div>
            </div>

            {!isOwnProfile && currentUserId && (
              <Button onClick={handleFollow} className="w-full">
                {isFollowing ? "آنفالو" : "فالو"}
              </Button>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          {posts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              هنوز پستی وجود ندارد
            </div>
          ) : (
            posts.map((post) => (
              <Post key={post.id} post={post} onDelete={loadProfile} />
            ))
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Profile;
