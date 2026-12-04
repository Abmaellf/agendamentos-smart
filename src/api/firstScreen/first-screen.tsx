import { Loader2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { requestWithSession } from "@/lib/session-client";
import type { GetProfileResponse } from "@/@types/profile";

export function FirstScreen() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    requestWithSession<GetProfileResponse>({ url: '/auth/me', method: 'GET' })
      .then((response) => {
        if (active) {
          const role = response.data?.role
          navigate(role === 'SUPER_ADMIN_GLOBAL' ? '/platform/clinic-settings' : '/appointments', { replace: true });
        }
      })
      .catch(() => {
        if (active) {
          navigate('/sign-in', { replace: true });
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  if (loading) {
    return <Loader2Icon className="animate-spin w-6 h-6" />;
  }

  return null;
}
