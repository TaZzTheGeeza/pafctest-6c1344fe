import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useNicuHomepageEnabled() {
  const { data = false } = useQuery({
    queryKey: ["nicu-homepage-enabled"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("value").eq("key", "nicu_homepage_enabled").maybeSingle();
      if (error) throw error;
      return data?.value === "true";
    },
  });
  return { enabled: data };
}
