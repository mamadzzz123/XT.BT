import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";

const Explore = () => {
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadUsers();
  }, [searchParams]);

  const loadUsers = async () => {
    try {
      const searchQuery = searchParams.get("search");
      let query = supabase.from("profiles").select("*");

      if (searchQuery) {
        query = query.or(
          `username.ilike.%${searchQuery}%,display_name.ilike.%${searchQuery}%`
        );
      }

      const { data, error } = await query.order("created_at", { ascending: false }).limit(20);

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error("Error loading users:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">کاوش کاربران</h1>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            کاربری پیدا نشد
          </div>
        ) : (
          <div className="space-y-3">
            {users.map((user) => (
              <Card key={user.id} className="hover:shadow-md transition-shadow">
                <CardContent className="flex items-center justify-between p-4">
                  <div
                    className="flex items-center gap-3 cursor-pointer flex-1"
                    onClick={() => navigate(`/profile/${user.username}`)}
                  >
                    <Avatar>
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {user.display_name?.[0] || user.username[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{user.display_name || user.username}</p>
                      <p className="text-sm text-muted-foreground">@{user.username}</p>
                      {user.bio && <p className="text-sm text-muted-foreground mt-1">{user.bio}</p>}
                    </div>
                  </div>
                  <Button onClick={() => navigate(`/profile/${user.username}`)}>
                    مشاهده پروفایل
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Explore;
