import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <Card>
      <CardContent className="space-y-4 py-10 text-center">
        <h2 className="text-xl font-semibold">页面不存在</h2>
        <p className="text-muted-foreground">你访问的路径无效，返回首页继续使用。</p>
        <Button asChild>
          <Link to="/">返回首页</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

