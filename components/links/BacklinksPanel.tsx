"use client";

import React, { useEffect } from 'react';
import { ArrowLeft, FileText, Folder, ExternalLink } from 'lucide-react';
import { useStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { LinkType } from '@/lib/types';

interface BacklinksPanelProps {
  nodeId: string;
}

const getLinkTypeColor = (linkType: LinkType) => {
  switch (linkType) {
    case 'reference': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
    case 'depends_on': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
    case 'inspired_by': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
    case 'contradicts': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
    case 'extends': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
    default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
  }
};

const getLinkTypeLabel = (linkType: LinkType) => {
  switch (linkType) {
    case 'reference': return 'References';
    case 'depends_on': return 'Depends on';
    case 'inspired_by': return 'Inspired by';
    case 'contradicts': return 'Contradicts';
    case 'extends': return 'Extends';
    default: return linkType;
  }
};

export function BacklinksPanel({ nodeId }: BacklinksPanelProps) {
  const router = useRouter();
  const { 
    getBacklinks, 
    getLinksFromNode, 
    getRelatedNodes, 
    loadLinksForNode,
    loadingLinks 
  } = useStore();

  // Load links when component mounts
  useEffect(() => {
    loadLinksForNode(nodeId);
  }, [nodeId, loadLinksForNode]);

  const backlinks = getBacklinks(nodeId);
  const outgoingLinks = getLinksFromNode(nodeId);
  const relatedNodes = getRelatedNodes(nodeId);

  const handleNavigateToNode = (targetNodeId: string) => {
    router.push(`/node/${targetNodeId}`);
  };

  if (loadingLinks) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-lg">Connections</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-4">
            <div className="text-sm text-muted-foreground">Loading connections...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const hasConnections = backlinks.length > 0 || outgoingLinks.length > 0;

  if (!hasConnections) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-lg">Connections</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <ExternalLink className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              No connections yet. Start linking by typing{' '}
              <code className="px-1 py-0.5 bg-muted rounded text-xs">[[Node Name]]</code>
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <ExternalLink className="h-5 w-5" />
          Connections
          <Badge variant="secondary" className="text-xs">
            {backlinks.length + outgoingLinks.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Incoming Links (Backlinks) */}
        {backlinks.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Linked from ({backlinks.length})
            </h4>
            <div className="space-y-2">
              {backlinks.map(({ sourceNode, link }) => (
                <div
                  key={link.id}
                  className="flex items-start gap-3 p-2 rounded-md hover:bg-accent/50 cursor-pointer transition-colors"
                  onClick={() => handleNavigateToNode(sourceNode.id)}
                >
                  {sourceNode.type === 'folder' ? (
                    <Folder className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                  ) : (
                    <FileText className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h5 className="text-sm font-medium truncate">{sourceNode.title}</h5>
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${getLinkTypeColor(link.linkType)}`}
                      >
                        {getLinkTypeLabel(link.linkType)}
                      </Badge>
                    </div>
                    {link.contextText && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        "{link.contextText}"
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(link.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Outgoing Links */}
        {outgoingLinks.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <ExternalLink className="h-4 w-4" />
              Links to ({outgoingLinks.length})
            </h4>
            <div className="space-y-2">
              {outgoingLinks.map((link) => {
                const targetNode = relatedNodes.find(node => node.id === link.targetNodeId);
                if (!targetNode) return null;

                return (
                  <div
                    key={link.id}
                    className="flex items-start gap-3 p-2 rounded-md hover:bg-accent/50 cursor-pointer transition-colors"
                    onClick={() => handleNavigateToNode(targetNode.id)}
                  >
                    {targetNode.type === 'folder' ? (
                      <Folder className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                    ) : (
                      <FileText className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h5 className="text-sm font-medium truncate">{targetNode.title}</h5>
                        <Badge 
                          variant="outline" 
                          className={`text-xs ${getLinkTypeColor(link.linkType)}`}
                        >
                          {getLinkTypeLabel(link.linkType)}
                        </Badge>
                      </div>
                      {link.contextText && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          "{link.contextText}"
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(link.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Related Nodes Summary */}
        {relatedNodes.length > 0 && (
          <div className="pt-2 border-t">
            <p className="text-xs text-muted-foreground">
              Connected to {relatedNodes.length} node{relatedNodes.length !== 1 ? 's' : ''}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}