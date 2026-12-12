import Vision
import CoreImage
import Foundation
let a=CommandLine.arguments
let inURL=URL(fileURLWithPath:a[1]), outURL=URL(fileURLWithPath:a[2])
guard let ci=CIImage(contentsOf:inURL,options:[.applyOrientationProperty:true]) else{print("no lee");exit(1)}
let h=VNImageRequestHandler(ciImage:ci); let r=VNGenerateForegroundInstanceMaskRequest()
try h.perform([r])
guard let o=r.results?.first else{print("sin objeto",a[1]);exit(2)}
let all=o.allInstances
let b=try o.generateMaskedImage(ofInstances:all,from:h,croppedToInstancesExtent:true)
let c=CIContext(); try c.writePNGRepresentation(of:CIImage(cvPixelBuffer:b),to:outURL,format:.RGBA8,colorSpace:CGColorSpace(name:CGColorSpace.sRGB)!)
print("ok",a[2],all.count)
