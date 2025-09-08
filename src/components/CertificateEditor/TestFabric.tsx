import { useEffect, useRef } from 'react';
import * as fabric from 'fabric';

const TestFabric = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    try {
      const canvas = new fabric.Canvas(canvasRef.current, {
        width: 400,
        height: 300,
        backgroundColor: '#f0f0f0'
      });

      // Add a test text
      const text = new fabric.Text('Fabric.js Test', {
        left: 200,
        top: 150,
        fontSize: 24,
        fill: '#333',
        originX: 'center',
        originY: 'center'
      });

      canvas.add(text);

      console.log('Fabric.js test canvas created successfully');

      return () => {
        canvas.dispose();
      };
    } catch (error) {
      console.error('Fabric.js test failed:', error);
    }
  }, []);

  return (
    <div className="p-4">
      <h3 className="text-lg font-semibold mb-4">Fabric.js Test</h3>
      <canvas ref={canvasRef} className="border border-gray-300" />
    </div>
  );
};

export default TestFabric;