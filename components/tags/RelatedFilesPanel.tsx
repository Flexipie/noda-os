"use client";

import React, { useEffect, useState } from 'react';
import { FileText, Folder, Tag, ExternalLink } from 'lucide-react';
import { useStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { Node } from '@/lib/types';

interface RelatedFilesPanelProps {
  nodeId: string;
}

interface RelatedNodeGroup {
  node: Node;
  sharedTags: string[];
  sharedCount: number;
}

export function RelatedFilesPanel({ nodeId }: RelatedFilesPanelProps) {
  const router = useRouter();
  const { getRelatedNodesByTags, loadingTags } = useStore();
  const [relatedNodes, setRelatedNodes] = useState<RelatedNodeGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadRelatedNodes() {
      setLoading(true);
      try {
        const related = await getRelatedNodesByTags(nodeId, 1);
        setRelatedNodes(related);
      } catch (error) {
        console.error('Failed to load related nodes:', error);
      } finally {
        setLoading(false);
      }
    }

    loadRelatedNodes();
  }, [nodeId, getRelatedNodesByTags]);

  const handleNavigateToNode = (targetNodeId: string) => {
    router.push(`/node/${targetNodeId}`);
  };

  const handleNavigateToTag = (tag: string) => {
    router.push(`/tag/${encodeURIComponent(tag)}`);
  };

  // Group nodes by relationship strength
  const stronglyRelated = relatedNodes.filter(r => r.sharedCount >= 3);
  const related = relatedNodes.filter(r => r.sharedCount === 2);
  const looselyRelated = relatedNodes.filter(r => r.sharedCount === 1);

  if (loading || loadingTags) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-lg">Related Files</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-4">
            <div className="text-sm text-muted-foreground">Loading connections...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const hasRelated = relatedNodes.length > 0;

  if (!hasRelated) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Tag className="h-5 w-5" />
            Related Files
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <Tag className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              No related files yet. Add tags to discover connections!
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const renderRelatedGroup = (
    title: string,
    nodes: RelatedNodeGroup[],
    icon: React.ReactNode
  ) => {
    if (nodes.length === 0) return null;

    return (
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          {icon}
          {title} ({nodes.length})
        </h4>
        <div className="space-y-2">
          {nodes.map(({ node, sharedTags, sharedCount }) => (
            <div
              key={node.id}
              className="flex items-start gap-3 p-3 rounded-md bg-accent/30 hover:bg-accent/50 cursor-pointer transition-colors border border-border/50"
              onClick={() => handleNavigateToNode(node.id)}
            >
              {node.type === 'folder' ? (
                <Folder className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
              ) : (
                <FileText className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h5 className="text-sm font-medium truncate">{node.title}</h5>
                  <Badge variant="secondary" className="text-xs flex-shrink-0">
                    {sharedCount} tag{sharedCount !== 1 ? 's' : ''}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {sharedTags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="outline"
                      className="text-xs cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNavigateToTag(tag);
                      }}
                    >
                      #{tag}
                    </Badge>
                  ))}
                </div>
                {node.updatedAt && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Updated {formatDistanceToNow(new Date(node.updatedAt), { addSuffix: true })}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Tag className="h-5 w-5" />
          Related Files
          <Badge variant="secondary" className="text-xs">
            {relatedNodes.length}
          </Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground mt-1">
          Files connected through shared tags
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {renderRelatedGroup(
          "Strongly Related",
          stronglyRelated,
          <ExternalLink className="h-4 w-4 text-green-600 dark:text-green-400" />
        )}

        {renderRelatedGroup(
          "Related",
          related,
          <ExternalLink className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        )}

        {renderRelatedGroup(
          "Loosely Related",
          looselyRelated,
          <ExternalLink className="h-4 w-4 text-gray-600 dark:text-gray-400" />
        )}
      </CardContent>
    </Card>
  );
}