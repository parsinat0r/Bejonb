plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.ksp)
}

android {
    namespace = "com.bejonb"
    compileSdk = 37

    defaultConfig {
        applicationId = "com.bejonb.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 10003
        versionName = "1.0.0-rc.3"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    flavorDimensions += "edition"

    productFlavors {
        create("public") {
            dimension = "edition"
            applicationId = "com.bejonb.app"
            buildConfigField("boolean", "ENABLE_PRIVATE_SYNC", "false")
            buildConfigField("boolean", "ENABLE_MEDOFAST", "false")
            buildConfigField("boolean", "SEED_PERSONAL_PLAN", "false")
            buildConfigField("String", "DEFAULT_WORKER_URL", "\"\"")
            manifestPlaceholders["appName"] = "@string/app_name_public"
        }
        create("personal") {
            dimension = "edition"
            applicationId = "com.bejonb.app"
            applicationIdSuffix = ".personal"
            versionNameSuffix = "-personal"
            buildConfigField("boolean", "ENABLE_PRIVATE_SYNC", "true")
            buildConfigField("boolean", "ENABLE_MEDOFAST", "true")
            buildConfigField("boolean", "SEED_PERSONAL_PLAN", "true")
            buildConfigField("String", "DEFAULT_WORKER_URL", "\"https://bejonb-study-private.pages.dev\"")
            manifestPlaceholders["appName"] = "@string/app_name_personal"
        }
    }

    signingConfigs {
        create("release") {
            storeFile = System.getenv("BEJONB_KEYSTORE_PATH")?.takeIf { it.isNotBlank() }?.let { file(it) }
            storePassword = System.getenv("BEJONB_KEYSTORE_PASSWORD")
            keyAlias = System.getenv("BEJONB_KEY_ALIAS")
            keyPassword = System.getenv("BEJONB_KEY_PASSWORD")
        }
    }

    val verifyPublicSigning = tasks.register("verifyPublicSigning") {
        doLast {
            val names = listOf("KEYSTORE_PATH", "KEYSTORE_PASSWORD", "KEY_ALIAS", "KEY_PASSWORD")
            check(names.all { !System.getenv("BEJONB_$it").isNullOrBlank() }) {
                "Public release requires BEJONB signing credentials."
            }
        }
    }
    tasks.matching { it.name == "prePublicReleaseBuild" }.configureEach {
        dependsOn(verifyPublicSigning)
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.getByName("release")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        create("preview") {
            initWith(getByName("release"))
            applicationIdSuffix = ".preview"
            versionNameSuffix = "-preview"
            isDebuggable = false
            signingConfig = signingConfigs.getByName("debug")
            matchingFallbacks += listOf("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_21
        targetCompatibility = JavaVersion.VERSION_21
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    testOptions {
        unitTests.isIncludeAndroidResources = true
    }

    sourceSets {
        getByName("androidTest") {
            assets.srcDirs("$projectDir/schemas")
        }
        getByName("test") {
            assets.srcDirs("$projectDir/schemas")
        }
    }
}

ksp {
    arg("room.schemaLocation", "$projectDir/schemas")
    arg("room.incremental", "true")
}

kotlin {
    jvmToolchain(21)
    compilerOptions {
        optIn.addAll(
            "androidx.compose.material3.ExperimentalMaterial3Api",
            "androidx.compose.material3.ExperimentalMaterial3ExpressiveApi",
            "androidx.compose.foundation.layout.ExperimentalLayoutApi",
            "androidx.compose.foundation.ExperimentalFoundationApi",
            "androidx.compose.animation.ExperimentalSharedTransitionApi",
            "kotlinx.coroutines.ExperimentalCoroutinesApi",
        )
    }
}

dependencies {
    implementation(project(":core:domain"))

    implementation(platform(libs.compose.bom))
    implementation(libs.compose.ui)
    implementation(libs.compose.ui.graphics)
    implementation(libs.compose.ui.tooling.preview)
    debugImplementation(libs.compose.ui.tooling)
    implementation(libs.compose.animation)
    implementation(libs.compose.foundation)
    implementation(libs.compose.material.icons)
    implementation(libs.compose.material3)
    implementation(libs.graphics.shapes)
    implementation(libs.activity.compose)

    implementation(libs.navigation3.runtime)
    implementation(libs.navigation3.ui)

    implementation(libs.core.ktx)
    implementation(libs.lifecycle.runtime.compose)
    implementation(libs.lifecycle.viewmodel.compose)

    implementation(libs.room.runtime)
    implementation(libs.room.ktx)
    ksp(libs.room.compiler)
    implementation(libs.datastore.preferences)
    implementation(libs.work.runtime.ktx)
    implementation(libs.glance.appwidget)
    implementation(libs.glance.material3)

    implementation(libs.koin.android)
    implementation(libs.koin.compose)
    implementation(libs.koin.workmanager)

    implementation(libs.ktor.client.okhttp)
    implementation(libs.ktor.client.content.negotiation)
    implementation(libs.ktor.serialization.json)
    implementation(libs.coil.compose)
    implementation(libs.kotlinx.serialization.json)

    testImplementation(libs.junit)
    testImplementation(libs.turbine)
    testImplementation(libs.robolectric)
    testImplementation(libs.room.testing)
    testImplementation(libs.work.testing)
    testImplementation(libs.ktor.client.mock)
    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(platform(libs.compose.bom))
    testImplementation(libs.compose.ui.test.junit4)
    debugImplementation(libs.compose.ui.test.manifest)
}
