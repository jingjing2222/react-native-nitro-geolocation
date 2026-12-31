#include <jni.h>
#include <fbjni/fbjni.h>
#include "nitrogeobackgroundOnLoad.hpp"

JNIEXPORT jint JNICALL JNI_OnLoad(JavaVM* vm, void*) {
  return facebook::jni::initialize(vm, [] {
    margelo::nitro::nitrogeobackground::registerAllNatives();
  });
}
