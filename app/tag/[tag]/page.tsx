"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { MainPane } from "@/components/layout/MainPane";
import { useStore } from "@/lib/store";
import { Node } from "@/lib/types";
import { Tag, FileText, Folder, Hash } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MinimalistNodeListItem } from "@/components/nodes/MinimalistNodeListItem";
import { formatDistanceToNow } from "date-fns";

export default function TagPage() {
  const params = useParams();
  const router = useRouter();
  const tag = decodeURIComponent(params.tag as string);
  const { getNodesByTag, getTagStats } = useStore();
  const [nodes, setNodes] = useState<Node[]>([]);
  const [tagCount, setTagCount] = useState(0);
  const [relatedTags, setRelatedTags] = useState<Array<{ tag: string; count: number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTagData() {
      setLoading(true);
      try {
        // Load nodes with this tag
        const taggedNodes = await getNodesByTag(tag);
        setNodes(taggedNodes);

        // Get tag stats
        const stats = await getTagStats();
        const currentTagStats = stats.find(s => s.tag === tag);
        setTagCount(currentTagStats?.count || taggedNodes.length);

        // Find related tags (tags that frequently appear with this tag)
        const tagCounts = new Map<string, number>();
        taggedNodes.forEach(node => {
          if (node.tags) {
            node.tags.forEach(t => {
              if (t !== tag) {
                tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
              }
            });
          }
        });

        const related = Array.from(tagCounts.entries())
          .map(([tag, count]) => ({ tag, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10);

        setRelatedTags(related);
      } catch (error) {
        console.error('Failed to load tag data:', error);
      } finally {
        setLoading(false);
      }
    }

    loadTagData();
  }, [tag, getNodesByTag, getTagStats]);

  const handleNodeClick = (node: Node) => {
    router.push(`/node/${node.id}`);
  };

  const handleRelatedTagClick = (relatedTag: string) => {
    router.push(`/tag/${encodeURIComponent(relatedTag)}`);
  };

  const fileCount = nodes.filter(n => n.type === 'file').length;
  const folderCount = nodes.filter(n => n.type === 'folder').length;

  return (
    <div className="h-screen flex flex-col">
      <TopBar />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <MainPane>
          <div className="max-w-4xl mx-auto w-full space-y-6 p-6">
            {/* Header */}
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-3 rounded-lg bg-primary/10">
                  <Tag className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h1 className="text-3xl font-bold">#{tag}</h1>
                    <Badge variant="secondary" className="text-sm">
                      {tagCount} {tagCount === 1 ? 'file' : 'files'}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">
                    {fileCount} {fileCount === 1 ? 'file' : 'files'} · {folderCount} {folderCount === 1 ? 'folder' : 'folders'}
                  </p>
                </div>
              </div>

              {/* Related Tags */}
              {relatedTags.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Hash className="h-4 w-4" />
                      Related Tags
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {relatedTags.map(({ tag: relatedTag, count }) => (
                        <Badge
                          key={relatedTag}
                          variant="outline"
                          className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                          onClick={() => handleRelatedTagClick(relatedTag)}
                        >
                          #{relatedTag}
                          <span className="ml-1 text-xs opacity-70">({count})</span>
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Files List */}
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Files with this tag</h2>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-sm text-muted-foreground">Loading files...</div>
                </div>
              ) : nodes.length === 0 ? (
                <div className="text-center py-12">
                  <Tag className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <p className="text-muted-foreground">No files found with this tag</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {nodes.map((node) => (
                    <div
                      key={node.id}
                      onClick={() => handleNodeClick(node)}
                      className="cursor-pointer"
                    >
                      <MinimalistNodeListItem
                        node={node}
                        onSelect={handleNodeClick}
                        sortable={false}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Stats */}
            {nodes.length > 0 && (
              <Card>
                <CardContent className="pt-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div>
                      <div className="text-2xl font-bold">{nodes.length}</div>
                      <div className="text-xs text-muted-foreground">Total Items</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold">{fileCount}</div>
                      <div className="text-xs text-muted-foreground">Files</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold">{folderCount}</div>
                      <div className="text-xs text-muted-foreground">Folders</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold">{relatedTags.length}</div>
                      <div className="text-xs text-muted-foreground">Related Tags</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </MainPane>
      </div>
    </div>
  );
}