/// OpenCode Remote Flutter SDK
///
/// This library provides a Dart/Flutter client for connecting to
/// OpenCode Remote servers.
///
/// ## Usage
///
/// ```dart
/// import 'package:opencode_remote/opencode_remote.dart';
///
/// void main() async {
///   final config = OpenCodeConfig(
///     host: 'localhost',
///     port: 4097,
///   );
///   
///   final client = OpenCodeRemoteClient(config);
///   await client.connect();
///   
///   // Use the client to interact with OpenCode
///   
///   await client.disconnect();
/// }
/// ```
library opencode_remote;

export 'src/client.dart';
export 'src/config.dart';
export 'src/exceptions.dart';
export 'src/protocol/message.dart';
export 'src/crypto.dart';
export 'src/websocket_client.dart';
export 'src/protocol/types.dart';
