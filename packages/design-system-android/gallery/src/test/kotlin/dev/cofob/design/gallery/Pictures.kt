package dev.cofob.design.gallery

import com.github.takahirom.roborazzi.AwtImageWriter
import com.github.takahirom.roborazzi.ExperimentalRoborazziApi
import com.github.takahirom.roborazzi.JvmImageIoFormat
import com.github.takahirom.roborazzi.RoborazziOptions
import com.luciad.imageio.webp.WebPWriteParam
import java.util.Locale
import javax.imageio.IIOImage
import javax.imageio.ImageIO
import javax.imageio.ImageWriteParam

/** Lossless WebP in the smallest files. The format of Roborazzi uses a faster setting, and its files are a third larger. */
@OptIn(ExperimentalRoborazziApi::class)
private val smallWebP = AwtImageWriter { file, _, image ->
    val writer = ImageIO.getImageWritersByMIMEType("image/webp").next()
    val settings = WebPWriteParam(Locale.ROOT).apply {
        compressionMode = ImageWriteParam.MODE_EXPLICIT
        setCompressionType(compressionTypes[WebPWriteParam.LOSSLESS_COMPRESSION])
        compressionQuality = 1f
        method = 6
    }
    file.parentFile?.mkdirs()
    file.delete()
    ImageIO.createImageOutputStream(file).use { stream ->
        writer.output = stream
        writer.write(null, IIOImage(image, null, null), settings)
    }
    writer.dispose()
}

@OptIn(ExperimentalRoborazziApi::class)
internal val pictureOptions = RoborazziOptions(
    recordOptions = RoborazziOptions.RecordOptions(imageIoFormat = JvmImageIoFormat(awtImageWriter = smallWebP)),
)
