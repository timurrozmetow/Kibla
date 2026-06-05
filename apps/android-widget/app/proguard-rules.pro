# kotlinx.serialization — сохраняем сгенерированные сериализаторы
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.**
-keepclassmembers class kotlinx.serialization.json.** {
    *** Companion;
}
-keepclasseswithmembers class kotlinx.serialization.json.** {
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class com.kibla.widget.**$$serializer { *; }
-keepclassmembers class com.kibla.widget.** {
    *** Companion;
}
-keepclasseswithmembers class com.kibla.widget.** {
    kotlinx.serialization.KSerializer serializer(...);
}
