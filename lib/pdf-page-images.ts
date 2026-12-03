type Matrix = [number, number, number, number, number, number];
export function multiplyMatrix(a: Matrix, b: Matrix): Matrix {
  return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
}
/** Conservative geometry preselection. A human must still exclude plans, maps and collages. */
export function hasFullPageImage(ops: { fnArray: number[]; argsArray: unknown[][] }, codes: {save:number;restore:number;transform:number;paintImageXObject:number;paintInlineImageXObject:number}, view: number[]) {
  let matrix: Matrix = [1,0,0,1,0,0]; const stack: Matrix[] = [];
  const [x0,y0,x1,y1] = view; const w = x1-x0; const h = y1-y0;
  for (let i=0;i<ops.fnArray.length;i++) {
    const code = ops.fnArray[i];
    if (code === codes.save) stack.push([...matrix]);
    else if (code === codes.restore) matrix = stack.pop() ?? [1,0,0,1,0,0];
    else if (code === codes.transform) matrix = multiplyMatrix(matrix,ops.argsArray[i] as Matrix);
    else if (code === codes.paintImageXObject || code === codes.paintInlineImageXObject) {
      const xs=[matrix[4],matrix[0]+matrix[4],matrix[2]+matrix[4],matrix[0]+matrix[2]+matrix[4]];
      const ys=[matrix[5],matrix[1]+matrix[5],matrix[3]+matrix[5],matrix[1]+matrix[3]+matrix[5]];
      const overlapW=Math.max(0,Math.min(x1,Math.max(...xs))-Math.max(x0,Math.min(...xs)));
      const overlapH=Math.max(0,Math.min(y1,Math.max(...ys))-Math.max(y0,Math.min(...ys)));
      if(overlapW/w >= .97 && overlapH/h >= .97) return true;
    }
  }
  return false;
}
