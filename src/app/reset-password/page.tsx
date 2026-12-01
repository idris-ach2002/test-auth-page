import { Suspense } from "react";
import { ResetPassword } from "@/components/auth/password-flow";
export default function Page() { return <Suspense fallback={null}><ResetPassword locale="fr"/></Suspense>; }
