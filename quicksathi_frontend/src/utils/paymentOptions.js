import { useEffect, useState } from "react";
import api from "../config/api";

// Which payment methods the site offers right now (GET /api/payments/options). Online payment is
// assumed OFF until the server says otherwise, so a slow or failed call never offers a method that
// the server would refuse.
export function usePaymentOptions() {
  const [options, setOptions] = useState({ online: false, loaded: false });
  useEffect(() => {
    let cancelled = false;
    api
      .get("/payments/options")
      .then(({ data }) => { if (!cancelled) setOptions({ online: Boolean(data?.online), loaded: true }); })
      .catch(() => { if (!cancelled) setOptions({ online: false, loaded: true }); });
    return () => { cancelled = true; };
  }, []);
  return options;
}
