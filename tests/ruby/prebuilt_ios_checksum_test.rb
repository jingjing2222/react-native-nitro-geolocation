require "digest"
require "fileutils"
require "minitest/autorun"
require "tmpdir"

module Pod
  module UI
    module_function

    def puts(_message); end
    def warn(_message); end
  end
end

require_relative "../../packages/react-native-nitro-geolocation/scripts/prebuilt_ios"

class PrebuiltIOSChecksumTest < Minitest::Test
  def setup
    @temporary_directory = Dir.mktmpdir("nitro-prebuilt-ios-test")
    @original_home = ENV.fetch("HOME")
    @original_url_base = ENV["NITRO_GEOLOCATION_PREBUILT_URL_BASE"]
    ENV["HOME"] = File.join(@temporary_directory, "home")
    ENV["NITRO_GEOLOCATION_PREBUILT_URL_BASE"] = "file://#{release_directory}"
    FileUtils.mkdir_p(package_directory)
    create_release_asset
  end

  def teardown
    ENV["HOME"] = @original_home
    ENV["NITRO_GEOLOCATION_PREBUILT_URL_BASE"] = @original_url_base
    FileUtils.rm_rf(@temporary_directory)
  end

  def test_unversioned_split_sources_do_not_consume_bundled_v2_binaries
    dependencies = { "react-native" => "0.81.1", "react-native-nitro-modules" => "0.35.10" }
    dependencies.each do |name, number|
      dir = File.join(package_directory, "node_modules", name)
      FileUtils.mkdir_p(dir)
      File.write(File.join(dir, "package.json"), JSON.generate("version" => number))
    end
    manifest = File.join(package_directory, "package.json")
    write_version = lambda do |number|
      File.write(manifest, JSON.generate("version" => number, "devDependencies" => dependencies))
    end

    write_version.call("2.1.1")
    ENV.delete("NITRO_GEOLOCATION_PREBUILT_URL_BASE")
    refute NitroGeolocationPrebuiltIOS.prebuilt_abi_compatible?(package_directory)
    write_version.call("3.0.0-rc.0")
    assert NitroGeolocationPrebuiltIOS.prebuilt_abi_compatible?(package_directory)
  end

  def test_extracts_an_asset_with_a_matching_checksum
    assert NitroGeolocationPrebuiltIOS.ensure_framework(package_directory, package)
    assert_path_exists privacy_manifest_path
  end

  def test_replaces_a_tampered_cached_archive_before_extraction
    assert NitroGeolocationPrebuiltIOS.ensure_framework(package_directory, package)
    File.binwrite(cache_path, "tampered")

    assert NitroGeolocationPrebuiltIOS.ensure_framework(package_directory, package)
    assert_equal Digest::SHA256.file(asset_path).hexdigest,
      Digest::SHA256.file(cache_path).hexdigest
  end

  def test_reuses_verified_cache_without_release_network
    assert NitroGeolocationPrebuiltIOS.ensure_framework(package_directory, package)
    FileUtils.rm_rf(release_directory)
    FileUtils.rm_rf(File.join(package_directory, "prebuilds"))

    assert NitroGeolocationPrebuiltIOS.ensure_framework(package_directory, package)
    assert_path_exists privacy_manifest_path
  end

  def test_rejects_a_mismatched_release_checksum
    File.write(checksum_path, "#{'0' * 64}  #{asset_name}\n")

    refute NitroGeolocationPrebuiltIOS.ensure_framework(package_directory, package)
    refute_path_exists cache_path
    refute_path_exists cached_checksum_path

    write_release_checksum
    assert NitroGeolocationPrebuiltIOS.ensure_framework(package_directory, package)
  end

  private

  def package = { "version" => version }
  def version = "9.9.9"
  def package_directory = File.join(@temporary_directory, "package")
  def release_directory = File.join(@temporary_directory, "release")
  def asset_name = "react-native-nitro-geolocation-#{version}-ios.xcframework.zip"
  def asset_path = File.join(release_directory, asset_name)
  def checksum_path = "#{asset_path}.sha256"
  def cache_path = File.join(ENV.fetch("HOME"), "Library", "Caches",
    "react-native-nitro-geolocation", version, asset_name)
  def cached_checksum_path = "#{cache_path}.sha256"
  def privacy_manifest_path = File.join(package_directory, "prebuilds", "ios",
    "NitroGeolocation.xcframework", "ios-arm64", "NitroGeolocation.framework",
    "PrivacyInfo.xcprivacy")

  def create_release_asset
    framework = File.join(@temporary_directory, "archive",
      "NitroGeolocation.xcframework", "ios-arm64", "NitroGeolocation.framework")
    FileUtils.mkdir_p(framework)
    File.write(File.join(framework, "NitroGeolocation"), "binary")
    File.write(File.join(framework, "PrivacyInfo.xcprivacy"), "privacy")
    FileUtils.mkdir_p(release_directory)
    system("/usr/bin/ditto", "-c", "-k", "--keepParent",
      File.join(@temporary_directory, "archive", "NitroGeolocation.xcframework"),
      asset_path, exception: true)
    write_release_checksum
  end

  def write_release_checksum
    digest = Digest::SHA256.file(asset_path).hexdigest
    File.write(checksum_path, "#{digest}  #{asset_name}\n")
  end
end
