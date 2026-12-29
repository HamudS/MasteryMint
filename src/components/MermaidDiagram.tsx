import React, { useEffect, useState, useRef, memo } from "react";
import { Loader } from "../ui/components/Loader";
import { Alert } from "../ui/components/Alert";
import { FeatherAlertCircle } from "@subframe/core";

interface MermaidDiagramProps {
  chart: string;
  scale?: number;
}

// Memoized component to prevent unnecessary re-renders
export const MermaidDiagram: React.FC<MermaidDiagramProps> = memo(({ chart, scale = 1 }) => {
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const mermaidInitialized = useRef(false);
  const previousChart = useRef<string>("");

  useEffect(() => {
    // Skip rendering if the chart hasn't changed
    if (previousChart.current === chart) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    
    const renderDiagram = async () => {
      try {
        // Dynamically import mermaid
        const mermaidModule = await import('mermaid');
        const mermaid = mermaidModule.default;
        
        // Initialize mermaid only once
        if (!mermaidInitialized.current) {
          mermaid.initialize({
            startOnLoad: false,
            theme: "default",
            securityLevel: "strict",
            fontFamily: "Source Sans 3, sans-serif",
            fontSize: 14,
            flowchart: {
              useMaxWidth: true,
              htmlLabels: true,
              curve: 'basis'
            },
            themeVariables: {
              primaryColor: '#9333ea',
              primaryTextColor: '#1e1b19',
              primaryBorderColor: '#9333ea',
              lineColor: '#7e22ce',
              secondaryColor: '#a855f7',
              tertiaryColor: '#e9d5ff'
            }
          });
          mermaidInitialized.current = true;
        }
        
        try {
          const id = `mermaid-${Math.random().toString(36).substring(2, 11)}`;
          const { svg: svgCode } = await mermaid.render(id, chart);
          
          if (isMounted) {
            setSvg(svgCode);
            setError(null);
            previousChart.current = chart;
          }
        } catch (e) {
          console.error("Mermaid rendering error:", e);
          if (isMounted) {
            setError("Failed to render diagram. Please check the diagram syntax.");
          }
        }
      } catch (e) {
        console.error("Failed to load mermaid library:", e);
        if (isMounted) {
          setError("Failed to load diagram library.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
    
    // Small delay to prevent blocking the main thread during page load
    const timeoutId = setTimeout(renderDiagram, 100);

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, [chart]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center w-full h-full min-h-[200px]">
        <Loader size="medium" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert
        variant="error"
        icon={<FeatherAlertCircle />}
        title="Diagram Error"
        description={error}
      />
    );
  }

  if (svg) {
    return (
      <div 
        ref={containerRef}
        className="mermaid-diagram-container overflow-auto max-w-full"
        style={{ 
          transform: `scale(${scale})`, 
          transformOrigin: 'top center',
          maxHeight: '100%'
        }}
        dangerouslySetInnerHTML={{ __html: svg }} 
      />
    );
  }

  return null;
});

MermaidDiagram.displayName = 'MermaidDiagram';