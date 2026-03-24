import { Link } from "react-router-dom";
import { Clock3, Eye, Image as ImageIcon, Pencil, Trash2 } from "lucide-react";
import type { Problem } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusChip } from "./status-chip";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface ProblemCardProps {
  problem: Problem;
  selected: boolean;
  onToggleSelected: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ProblemCard({ problem, selected, onToggleSelected, onDelete }: ProblemCardProps) {
  return (
    <Card className="group transition hover:border-cyan-400/40">
      <CardHeader className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="line-clamp-1 text-base">{problem.title}</CardTitle>
          <StatusChip status={problem.status} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">{problem.subject}</Badge>
          <span className="inline-flex items-center gap-1">
            <Clock3 className="h-3.5 w-3.5" />
            {formatDateTime(problem.updatedAt)}
          </span>
          {problem.imagePaths.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <ImageIcon className="h-3.5 w-3.5" />
              {problem.imagePaths.length}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-muted-foreground">
        <p className="line-clamp-3">{problem.questionText}</p>
        <div className="flex flex-wrap gap-2">
          {problem.tags.slice(0, 3).map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </div>
      </CardContent>
      <CardFooter className="justify-between gap-2">
        <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <input type="checkbox" checked={selected} onChange={() => onToggleSelected(problem.id)} />
          批量选择
        </label>
        <div className="flex gap-2">
          <Button size="icon" variant="outline" asChild>
            <Link to={`/problems/${problem.id}`}>
              <Eye className="h-4 w-4" />
            </Link>
          </Button>
          <Button size="icon" variant="outline" asChild>
            <Link to={`/problems/${problem.id}/edit`}>
              <Pencil className="h-4 w-4" />
            </Link>
          </Button>
          <Button size="icon" variant="destructive" onClick={() => onDelete(problem.id)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}

