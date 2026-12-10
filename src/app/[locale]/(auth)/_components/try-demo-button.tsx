import Link from "next/link";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** "Try without signing in" on the sign-in screen: a white, full-width button under "Log in". */
export function TryDemoButton({ className }: { className?: string }) {
  return (
    <Button asChild variant="outline" size="lg" className={cn("w-full text-foreground", className)}>
      <Link href="/demo">Try without signing in</Link>
    </Button>
  );
}
